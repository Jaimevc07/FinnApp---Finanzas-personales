// Cuaderno de negocio: productos, pedidos y pagos. Todo corre dentro de enCuaderno() (rol de datos + RLS),
// así que las consultas no filtran el cuaderno a mano.
import { hoyNegocio, porCobrar, totalPedido, ZONA_NEGOCIO } from '../pedidos';
import { cop } from '../formato';
import {
  DESCRIPCION_VENTAS_DIA, MEDIOS_PAGO, NOMBRE_CATEGORIA_VENTAS, type Pedido, type RespuestaPedidos,
} from '../tipos';
import { ejecutar, insertar, todas, una } from './db';
import { registrar } from './repo';
import { quien } from './sesion';
import { iconoValido } from '../icono-valido';

type Fila = Record<string, unknown>;
const texto = (v: unknown, max = 160) => String(v ?? '').trim().slice(0, max);
/** Pesos enteros, nunca negativos (tope: 2.000 millones, lo que cabe en la columna). */
const pesos = (v: unknown) => Math.min(2_000_000_000, Math.max(0, Math.round(Number(v) || 0)));
/** Clave del catálogo o emoji elegido (lib/icono-valido.ts) */
const icono = iconoValido;
const esDia = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);

/* ---------- Productos ---------- */
export async function crearProducto(b: Fila) {
  const nombre = texto(b.nombre, 80);
  if (!nombre) throw new Error('Escribe el nombre del producto');
  const { m } = (await una<{ m: number }>('SELECT COALESCE(MAX(orden), -1) + 1 AS m FROM productos'))!;
  await ejecutar('INSERT INTO productos (nombre, precio, grupo, icono, activo, orden) VALUES (?, ?, ?, ?, ?, ?)',
    nombre, pesos(b.precio), texto(b.grupo, 40), icono(b.icono), b.activo === false ? false : true, m);
}

export async function actualizarProducto(id: number, b: Fila) {
  if (!(await una('SELECT 1 FROM productos WHERE id = ?', id))) throw new Error('Producto no encontrado');
  if (b.nombre !== undefined) {
    const nombre = texto(b.nombre, 80);
    if (!nombre) throw new Error('Escribe el nombre del producto');
    await ejecutar('UPDATE productos SET nombre = ? WHERE id = ?', nombre, id);
  }
  // Cambiar el precio no toca los pedidos ya hechos: cada ítem guarda el precio con que se vendió
  if (b.precio !== undefined) await ejecutar('UPDATE productos SET precio = ? WHERE id = ?', pesos(b.precio), id);
  if (b.grupo !== undefined) await ejecutar('UPDATE productos SET grupo = ? WHERE id = ?', texto(b.grupo, 40), id);
  if ('icono' in b) await ejecutar('UPDATE productos SET icono = ? WHERE id = ?', icono(b.icono), id);
  if (b.activo !== undefined) await ejecutar('UPDATE productos SET activo = ? WHERE id = ?', !!b.activo, id);
  if (b.archivado !== undefined) await ejecutar('UPDATE productos SET archivado = ? WHERE id = ?', !!b.archivado, id);
}

/** Quita un producto: si ya se vendió se archiva (las ventas lo siguen mostrando); si no, se borra. */
export async function quitarProducto(id: number) {
  if (await una('SELECT 1 FROM pedido_items WHERE producto_id = ? LIMIT 1', id)) {
    await ejecutar('UPDATE productos SET archivado = true, activo = false WHERE id = ?', id);
  } else {
    await ejecutar('DELETE FROM productos WHERE id = ?', id);
  }
}

/* ---------- Pedidos: lectura ---------- */
const SQL_PEDIDO = `
  SELECT json_build_object(
    'id', p.id, 'numero', p.numero, 'etiqueta', p.etiqueta, 'telefono', p.telefono, 'nota', p.nota,
    'descuento', p.descuento, 'cancelado', p.cancelado, 'motivo_cancelacion', p.motivo_cancelacion,
    'creado', p.creado, 'dia', (p.creado AT TIME ZONE '${ZONA_NEGOCIO}')::date::text,
    'creado_por', p.creado_por, 'editado', p.editado, 'editado_por', p.editado_por,
    'items', (SELECT COALESCE(json_agg(json_build_object(
        'id', i.id, 'producto_id', i.producto_id, 'nombre', i.nombre, 'precio', i.precio, 'cantidad', i.cantidad, 'nota', i.nota
      ) ORDER BY i.orden, i.id), '[]') FROM pedido_items i WHERE i.pedido_id = p.id),
    'pagos', (SELECT COALESCE(json_agg(json_build_object(
        'id', g.id, 'valor', g.valor, 'medio', g.medio, 'fecha', g.fecha, 'creado', g.creado, 'creado_por', g.creado_por
      ) ORDER BY g.id), '[]') FROM pedido_pagos g WHERE g.pedido_id = p.id)
  ) AS pedido
  FROM pedidos p`;

export async function leerPedido(id: number): Promise<Pedido> {
  const r = await una<{ pedido: Pedido }>(`${SQL_PEDIDO} WHERE p.id = ?`, id);
  if (!r) throw new Error('Pedido no encontrado');
  return r.pedido;
}

/**
 * Sin `dia`: los pedidos creados hoy más todos los que están por cobrar (de cualquier día).
 * Con `dia`: los creados ese día y los que recibieron un pago ese día.
 * Siempre con lo cobrado en el día consultado (suma de los pagos de esa fecha, de cualquier pedido).
 */
export async function listarPedidos(dia?: string | null): Promise<RespuestaPedidos> {
  const hoy = hoyNegocio();
  const d = esDia(dia) ? dia : hoy;
  const filas = esDia(dia)
    ? await todas<{ pedido: Pedido }>(`${SQL_PEDIDO}
        WHERE (p.creado AT TIME ZONE '${ZONA_NEGOCIO}')::date::text = ?
           OR EXISTS (SELECT 1 FROM pedido_pagos g WHERE g.pedido_id = p.id AND g.fecha = ?)
        ORDER BY p.id DESC LIMIT 500`, d, d)
    : await todas<{ pedido: Pedido }>(`${SQL_PEDIDO}
        WHERE (p.creado AT TIME ZONE '${ZONA_NEGOCIO}')::date::text = ?
           OR (NOT p.cancelado AND GREATEST(
                COALESCE((SELECT SUM(i.precio * i.cantidad) FROM pedido_items i WHERE i.pedido_id = p.id), 0) - p.descuento, 0)
              > COALESCE((SELECT SUM(g.valor) FROM pedido_pagos g WHERE g.pedido_id = p.id), 0))
        ORDER BY p.id DESC LIMIT 500`, d);
  const { cobrado } = (await una<{ cobrado: number }>('SELECT COALESCE(SUM(valor), 0)::float8 AS cobrado FROM pedido_pagos WHERE fecha = ?', d))!;
  return { pedidos: filas.map(f => f.pedido), hoy, dia: d, cobrado };
}

/* ---------- Pedidos: crear y editar ---------- */
type ItemEntrada = { id?: unknown; producto_id?: unknown; nombre?: unknown; precio?: unknown; cantidad?: unknown; nota?: unknown };
const cantidadDe = (v: unknown) => Math.min(999, Math.max(1, Math.round(Number(v) || 1)));
const itemsDe = (b: Fila): ItemEntrada[] => {
  if (!Array.isArray(b.items) || !b.items.length) throw new Error('Agrega al menos un producto al pedido');
  if (b.items.length > 100) throw new Error('El pedido tiene demasiados ítems');
  return b.items as ItemEntrada[];
};

/** Un ítem nuevo: de un producto (se copian su nombre y su precio de hoy) o de valor libre (descripción y precio a mano). */
async function insertarItem(pedidoId: number, it: ItemEntrada, orden: number) {
  const productoId = Number(it.producto_id) > 0 ? Number(it.producto_id) : null;
  let nombre: string, precio: number;
  if (productoId) {
    const p = await una<{ nombre: string; precio: number }>('SELECT nombre, precio FROM productos WHERE id = ? AND NOT archivado', productoId);
    if (!p) throw new Error('Uno de los productos ya no existe: vuelve a abrir el pedido');
    nombre = p.nombre; precio = p.precio;
  } else {
    nombre = texto(it.nombre, 80) || 'Otro';
    precio = pesos(it.precio);
  }
  await ejecutar('INSERT INTO pedido_items (pedido_id, producto_id, nombre, precio, cantidad, nota, orden) VALUES (?, ?, ?, ?, ?, ?, ?)',
    pedidoId, productoId, nombre, precio, cantidadDe(it.cantidad), texto(it.nota, 120), orden);
}

/** Crea un pedido sin pagos. El consecutivo se calcula con candado por cuaderno: dos a la vez no repiten número. */
export async function crearPedido(b: Fila): Promise<Pedido> {
  const items = itemsDe(b);
  await ejecutar(`SELECT pg_advisory_xact_lock(7421, app_cuaderno())`);
  const { n } = (await una<{ n: number }>('SELECT COALESCE(MAX(numero), 0) + 1 AS n FROM pedidos'))!;
  const id = await insertar('INSERT INTO pedidos (numero, etiqueta, telefono, nota, descuento, creado_por) VALUES (?, ?, ?, ?, ?, ?)',
    n, texto(b.etiqueta, 60), texto(b.telefono, 30), texto(b.nota, 200), pesos(b.descuento), quien()?.id ?? null);
  for (const [i, it] of items.entries()) await insertarItem(id, it, i);
  return leerPedido(id);
}

/**
 * Edita un pedido. Los ítems que ya existían (llegan con id) conservan el nombre y el precio con que se
 * vendieron: solo cambian cantidad y nota (los de valor libre, también descripción y precio). Los que no
 * llegan se quitan. No se puede dejar el total por debajo de lo ya pagado.
 */
export async function editarPedido(id: number, b: Fila): Promise<Pedido> {
  const antes = await leerPedido(id);
  if (antes.cancelado) throw new Error('Este pedido está cancelado: no se puede editar');
  for (const [k, max] of [['etiqueta', 60], ['telefono', 30], ['nota', 200]] as const) {
    if (b[k] !== undefined) await ejecutar(`UPDATE pedidos SET ${k} = ? WHERE id = ?`, texto(b[k], max), id);
  }
  if (b.descuento !== undefined) await ejecutar('UPDATE pedidos SET descuento = ? WHERE id = ?', pesos(b.descuento), id);
  if (b.items !== undefined) {
    const items = itemsDe(b);
    const previos = new Map(antes.items.map(i => [i.id, i]));
    const quedan = new Set<number>();
    for (const [orden, it] of items.entries()) {
      const previo = previos.get(Number(it.id));
      if (!previo) { await insertarItem(id, it, orden); continue; }
      quedan.add(previo.id);
      if (previo.producto_id === null) {
        await ejecutar('UPDATE pedido_items SET nombre = ?, precio = ?, cantidad = ?, nota = ?, orden = ? WHERE id = ?',
          it.nombre !== undefined ? texto(it.nombre, 80) || 'Otro' : previo.nombre, it.precio !== undefined ? pesos(it.precio) : previo.precio,
          cantidadDe(it.cantidad), texto(it.nota, 120), orden, previo.id);
      } else {
        await ejecutar('UPDATE pedido_items SET cantidad = ?, nota = ?, orden = ? WHERE id = ?', cantidadDe(it.cantidad), texto(it.nota, 120), orden, previo.id);
      }
    }
    for (const i of antes.items) if (!quedan.has(i.id)) await ejecutar('DELETE FROM pedido_items WHERE id = ?', i.id);
  }
  await ejecutar('UPDATE pedidos SET editado = now(), editado_por = ? WHERE id = ?', quien()?.id ?? null, id);
  const p = await leerPedido(id);
  const pagado = p.pagos.reduce((s, g) => s + g.valor, 0);
  if (totalPedido(p) < pagado) throw new Error(`El pedido ya tiene ${cop(pagado)} pagados: deshaz un pago antes de bajar el total`);
  return p;
}

/* ---------- Pagos y ventas del día ---------- */
/**
 * Deja el ingreso "Ventas del día" de esa fecha y ese medio igual a la suma de sus pagos (uno solo por día y
 * medio, no uno por pago: así Movimientos no crece sin límite). Si la suma queda en 0, se borra.
 */
async function recalcularVentas(fecha: string, medio: string) {
  // Dos pagos a la vez (celular y computador) no deben crear dos ingresos del mismo día y medio
  await ejecutar('SELECT pg_advisory_xact_lock(7422, app_cuaderno())');
  const { suma } = (await una<{ suma: number }>('SELECT COALESCE(SUM(valor), 0)::float8 AS suma FROM pedido_pagos WHERE fecha = ? AND medio = ?', fecha, medio))!;
  const mov = await una<{ id: number }>('SELECT id FROM movimientos WHERE ventas_dia AND fecha = ? AND medio = ?', fecha, medio);
  if (suma <= 0) {
    if (mov) await ejecutar('DELETE FROM movimientos WHERE id = ?', mov.id);
    return;
  }
  if (mov) {
    await ejecutar('UPDATE movimientos SET valor = ?, editado = now() WHERE id = ?', suma, mov.id);
    return;
  }
  // La categoría "Ventas" está protegida, pero si faltara (cuadernos viejos) se crea
  if (!(await una('SELECT 1 FROM categorias WHERE nombre = ?', NOMBRE_CATEGORIA_VENTAS))) {
    await ejecutar(`INSERT INTO categorias (nombre, seccion, orden) VALUES (?, 'ingreso', (SELECT COALESCE(MIN(orden), 0) - 1 FROM categorias))`, NOMBRE_CATEGORIA_VENTAS);
  }
  await ejecutar(`INSERT INTO movimientos (fecha, mes, tipo, descripcion, categoria, medio, valor, ventas_dia) VALUES (?, ?, 'ingreso', ?, ?, ?, ?, true)`,
    fecha, fecha.slice(0, 7), DESCRIPCION_VENTAS_DIA, NOMBRE_CATEGORIA_VENTAS, medio, suma);
}

/** Marca un pago (completo o un abono). Cuenta en el día de hoy, hora de Colombia. */
export async function registrarPago(id: number, b: Fila): Promise<Pedido> {
  // Candado del pedido: dos cobros a la vez (celular y computador) no pasan del total
  if (!(await una('SELECT 1 FROM pedidos WHERE id = ? FOR UPDATE', id))) throw new Error('Pedido no encontrado');
  const p = await leerPedido(id);
  if (p.cancelado) throw new Error('Este pedido está cancelado');
  const falta = porCobrar(p);
  if (falta <= 0) throw new Error('Este pedido ya está pagado');
  const valor = pesos(b.valor);
  if (valor <= 0) throw new Error('Escribe cuánto se pagó');
  if (valor > falta) throw new Error(`Solo faltan ${cop(falta)} por cobrar`);
  const medio = MEDIOS_PAGO.find(m => m === b.medio);
  if (!medio) throw new Error('Elige el medio de pago');
  const fecha = hoyNegocio();
  await ejecutar('INSERT INTO pedido_pagos (pedido_id, valor, medio, fecha, creado_por) VALUES (?, ?, ?, ?, ?)', id, valor, medio, fecha, quien()?.id ?? null);
  await recalcularVentas(fecha, medio);
  return leerPedido(id);
}

/** Deshace un pago: el ingreso de ventas de ese día baja (o desaparece). */
export async function deshacerPago(id: number, pagoId: number): Promise<Pedido> {
  const g = await una<{ valor: number; medio: string; fecha: string; numero: number }>(`DELETE FROM pedido_pagos g USING pedidos p
    WHERE g.id = ? AND g.pedido_id = ? AND p.id = g.pedido_id RETURNING g.valor, g.medio, g.fecha, p.numero`, pagoId, id);
  if (!g) throw new Error('Ese pago ya no existe');
  await recalcularVentas(g.fecha, g.medio);
  await registrar('movimiento', `deshizo un pago de ${cop(g.valor)} del pedido #${g.numero}`, `${g.medio} · ${g.fecha}`);
  return leerPedido(id);
}

/** Cancela un pedido sin pagos (si tiene, primero se deshacen). Pide el motivo; el pedido no se borra. */
export async function cancelarPedido(id: number, b: Fila): Promise<Pedido> {
  const p = await leerPedido(id);
  if (p.cancelado) return p;
  if (p.pagos.length) throw new Error('Este pedido tiene pagos: deshazlos antes de cancelarlo');
  const motivo = texto(b.motivo, 160);
  if (!motivo) throw new Error('Escribe por qué se cancela');
  await ejecutar('UPDATE pedidos SET cancelado = true, motivo_cancelacion = ?, editado = now(), editado_por = ? WHERE id = ?', motivo, quien()?.id ?? null, id);
  await registrar('movimiento', `canceló el pedido #${p.numero}`, `${cop(totalPedido(p))} · ${motivo}`);
  return leerPedido(id);
}
