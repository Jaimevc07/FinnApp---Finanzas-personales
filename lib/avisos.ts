// Qué avisarle hoy a un cuaderno por notificación: pagos, ingresos, presupuesto, resumen, metas, tarjetas,
// registrar y pedidos (los movimientos de otra persona se avisan al instante, ver lib/servidor/avisos.ts).
// Cada aviso trae una clave estable: el servidor no manda dos veces la misma a un mismo celular.
import { calcularMetas, cuposTarjetas, planVsReal, serie } from './calculos';
import { conSigno, cop, copCorto } from './formato';
import { etiquetaMes, mesAnterior } from './meses';
import { pagosDelMes } from './pagos';
import type { Estado } from './tipos';

export const TIPOS_AVISO = ['pagos', 'ingresos', 'presupuesto', 'movimientos', 'resumen', 'metas', 'tarjetas', 'registrar', 'pedidos'] as const;
export type TipoAviso = (typeof TIPOS_AVISO)[number];

export const INFO_AVISOS: Record<TipoAviso, { titulo: string; texto: string; soloNegocio?: boolean; soloHogar?: boolean }> = {
  pagos: { titulo: 'Pagos que se acercan', texto: '3 días antes, el día antes y el día. Si se pasa, también.', soloHogar: true },
  ingresos: { titulo: 'Ingresos del día', texto: 'El día en que debe llegar el sueldo u otro ingreso.', soloHogar: true },
  presupuesto: { titulo: 'Presupuesto en riesgo', texto: 'Cuando una categoría llega al 90 % o se pasa.', soloHogar: true },
  movimientos: { titulo: 'Movimientos de los demás', texto: 'Cuando otra persona del cuaderno registra algo.' },
  resumen: { titulo: 'Resumen semanal y del mes', texto: 'Los lunes, la semana; el día 1, cómo cerró el mes.' },
  metas: { titulo: 'Metas', texto: 'Al llegar a la mitad y a la meta, y si falta el aporte del mes.', soloHogar: true },
  tarjetas: { titulo: 'Tarjetas de crédito', texto: 'El día de corte y cuando queda poco cupo.', soloHogar: true },
  registrar: { titulo: 'Recordatorio de registrar', texto: 'A las 8 p. m., si en el día no se registró nada.' },
  pedidos: { titulo: 'Pedidos por cobrar', texto: 'En la mañana, los pedidos de días anteriores sin cobrar.', soloNegocio: true },
};

/** Botón de la notificación (Android): lo que hace se resuelve en el service worker y en /api/push/accion. */
export type AccionAviso = { accion: 'pagado' | 'recibido' | 'aportar' | 'registrar' | 'cerrar'; titulo: string };

/** Lo que se registra al tocar "Ya lo pagué", "Ya llegó" o "Aportar". */
export type RegistroAviso = { tipo: 'ingreso' | 'egreso'; valor: number; descripcion: string; categoria: string; rubro_id: number; mes: string };

export type Aviso = {
  tipo: TipoAviso;
  /** Única por aviso: no se manda dos veces la misma */
  clave: string;
  titulo: string;
  cuerpo: string;
  /** Adónde lleva al tocarlo */
  url: string;
  acciones?: AccionAviso[];
  registro?: RegistroAviso;
};

const dias = (n: number) => `${n} ${n === 1 ? 'día' : 'días'}`;
const DIAS_SEMANA_LUNES = 1;

/** Avisos de la mañana (7:00 a. m.) para un cuaderno de hogar. `hoy` es AAAA-MM-DD en hora de Colombia. */
export function avisosManana(e: Estado, hoy: string): Aviso[] {
  const mes = hoy.slice(0, 7);
  const dia = Number(hoy.slice(8, 10));
  const enPlan = e.periodos.some(p => p.id === mes);
  const avisos: Aviso[] = [];
  const pagos = enPlan ? pagosDelMes(e, mes, hoy) : [];

  // Pagos: 3 días antes, el día antes, el día y 1 y 3 días después si no se registró
  for (const p of pagos) {
    if (p.ingreso || p.pagado || p.faltan === null || ![3, 1, 0, -1, -3].includes(p.faltan)) continue;
    const f = p.faltan;
    const titulo = f > 1 ? `En ${dias(f)} vence ${p.rubro.nombre}` : f === 1 ? `Mañana vence ${p.rubro.nombre}` : f === 0 ? `Hoy vence ${p.rubro.nombre}` : `${p.rubro.nombre} venció hace ${dias(-f)}`;
    avisos.push({
      tipo: 'pagos', clave: `pago:${p.rubro.id}:${p.fecha}:${f}`, titulo,
      cuerpo: `${cop(p.valor)} · ${f < 0 ? 'aún no está registrado. ' : ''}Toca para registrarlo`,
      url: `/?nuevo=1&rubro=${p.rubro.id}&mes=${mes}`,
      acciones: [{ accion: 'pagado', titulo: 'Ya lo pagué' }, { accion: 'cerrar', titulo: 'Recordar mañana' }],
      registro: { tipo: 'egreso', valor: p.valor, descripcion: p.rubro.nombre, categoria: p.categoria, rubro_id: p.rubro.id, mes },
    });
  }

  // Ingresos que deben llegar hoy
  for (const p of pagos) {
    if (!p.ingreso || p.pagado || p.faltan !== 0) continue;
    avisos.push({
      tipo: 'ingresos', clave: `ingreso:${p.rubro.id}:${p.fecha}`, titulo: `Hoy debería llegar ${p.rubro.nombre}`,
      cuerpo: `${conSigno(p.valor, 'ingreso')} · toca si ya llegó`, url: `/?nuevo=1&rubro=${p.rubro.id}&mes=${mes}`,
      acciones: [{ accion: 'recibido', titulo: 'Ya llegó' }],
      registro: { tipo: 'ingreso', valor: p.valor, descripcion: p.rubro.nombre, categoria: p.categoria, rubro_id: p.rubro.id, mes },
    });
  }

  if (enPlan) {
    // Presupuesto: al 90 % y al pasarse, una vez por mes y categoría
    const ultimoDia = new Date(Number(mes.slice(0, 4)), Number(mes.slice(5, 7)), 0).getDate();
    const quedanDias = ultimoDia - dia + 1;
    for (const f of planVsReal(e, mes).filas) {
      if (f.plan <= 0) continue;
      const r = f.real / f.plan;
      if (r > 1) {
        avisos.push({ tipo: 'presupuesto', clave: `ppto:${f.nombre}:${mes}:100`, titulo: `Se pasaron en ${f.nombre}`,
          cuerpo: `Llevan ${copCorto(f.real)} de ${copCorto(f.plan)}: ${cop(f.real - f.plan)} de más`, url: '/presupuesto' });
      } else if (r >= 0.9) {
        avisos.push({ tipo: 'presupuesto', clave: `ppto:${f.nombre}:${mes}:90`, titulo: `${f.nombre} va en ${Math.round(r * 100)} %`,
          cuerpo: `Quedan ${cop(f.plan - f.real)} para ${dias(quedanDias)}`, url: '/presupuesto' });
      }
    }

    // Metas: la mitad, la meta cumplida y, desde el 25, el aporte del mes que falta
    for (const m of calcularMetas(e, serie(e), mes)) {
      if (m.pausada || m.meta.objetivo <= 0) continue;
      if (m.pct >= 1) avisos.push({ tipo: 'metas', clave: `meta:${m.meta.id}:100`, titulo: `¡Cumplieron la meta ${m.meta.nombre}!`, cuerpo: `${cop(m.actual)} ahorrados`, url: '/plan' });
      else if (m.pct >= 0.5) avisos.push({ tipo: 'metas', clave: `meta:${m.meta.id}:50`, titulo: `Van en la mitad de ${m.meta.nombre}`, cuerpo: `${cop(m.actual)} de ${cop(m.meta.objetivo)}`, url: '/plan' });
      const rubro = m.meta.rubro_id ? e.rubros.find(r => r.id === m.meta.rubro_id) : undefined;
      const aporte = rubro ? pagos.find(p => p.rubro.id === rubro.id) : undefined;
      if (dia >= 25 && rubro && m.meta.modo === 'aportes' && m.aporteActual > 0 && !aporte?.pagado) {
        const pagado = e.movimientos.some(x => x.rubro_id === rubro.id && x.mes === mes);
        const cat = e.categorias.find(c => c.id === rubro.categoria_id);
        if (!pagado && cat) avisos.push({
          tipo: 'metas', clave: `meta-aporte:${m.meta.id}:${mes}`, titulo: `Falta el aporte a ${m.meta.nombre}`,
          cuerpo: `${cop(m.aporteActual)} de este mes`, url: `/?nuevo=1&rubro=${rubro.id}&mes=${mes}`,
          acciones: [{ accion: 'aportar', titulo: 'Aportar' }],
          registro: { tipo: 'egreso', valor: m.aporteActual, descripcion: `Aporte ${m.meta.nombre}`, categoria: cat.nombre, rubro_id: rubro.id, mes },
        });
      }
    }

    // Tarjetas: día de corte y cupo por debajo del 10 %
    for (const t of cuposTarjetas(e, mes)) {
      if (t.rubro.dia_corte === dia) avisos.push({
        tipo: 'tarjetas', clave: `corte:${t.rubro.id}:${hoy}`, titulo: `Hoy es el corte de ${t.rubro.nombre}`,
        cuerpo: 'Lo que compres desde mañana entra al siguiente extracto', url: '/plan',
      });
      if (t.cupo > 0 && t.disponible < t.cupo * 0.1) avisos.push({
        tipo: 'tarjetas', clave: `cupo:${t.rubro.id}:${mes}`, titulo: `Queda poco cupo en ${t.rubro.nombre}`,
        cuerpo: t.disponible > 0 ? `Disponible ${cop(t.disponible)} de ${cop(t.cupo)}` : `Se pasaron del cupo por ${cop(-t.disponible)}`, url: '/plan',
      });
    }
  }

  // Resumen: los lunes, la semana que pasó; el día 1, cómo cerró el mes anterior
  if (new Date(`${hoy}T12:00:00Z`).getUTCDay() === DIAS_SEMANA_LUNES) {
    const desde = new Date(`${hoy}T12:00:00Z`); desde.setUTCDate(desde.getUTCDate() - 7);
    const d = desde.toISOString().slice(0, 10);
    const semana = e.movimientos.filter(m => m.tipo === 'egreso' && m.fecha >= d && m.fecha < hoy).reduce((s, m) => s + m.valor, 0);
    const real = enPlan ? planVsReal(e, mes) : null;
    avisos.push({
      tipo: 'resumen', clave: `semana:${hoy}`, titulo: `La semana pasada gastaron ${copCorto(semana)}`,
      cuerpo: real ? `En ${etiquetaMes(mes)} ${real.ingresos - real.egresos < 0 ? 'faltan' : 'les quedan'} ${cop(Math.abs(real.ingresos - real.egresos))}` : 'Toca para ver el mes',
      url: '/',
    });
  }
  if (dia === 1) {
    const previo = mesAnterior(mes);
    if (e.periodos.some(p => p.id === previo)) {
      const r = planVsReal(e, previo);
      const neto = r.ingresos - r.egresos;
      // Sin nada registrado ese mes no hay cierre que contar
      if (r.ingresos > 0 || r.egresos > 0) avisos.push({
        tipo: 'resumen', clave: `cierre:${previo}`, titulo: `Cerró ${etiquetaMes(previo)}: ${neto < 0 ? 'faltaron' : 'sobraron'} ${copCorto(Math.abs(neto))}`,
        cuerpo: `Entró ${copCorto(r.ingresos)} y salió ${copCorto(r.egresos)}`, url: '/movimientos',
      });
    }
  }
  return avisos;
}

/** Aviso de la noche (8:00 p. m.): si en el día nadie registró nada. */
export function avisoRegistrar(e: Estado, hoy: string, creadosHoy: number, negocio: boolean): Aviso | null {
  if (creadosHoy > 0) return null;
  return {
    tipo: 'registrar', clave: `registrar:${hoy}`, titulo: negocio ? '¿Hubo gastos en el negocio hoy?' : '¿Hubo gastos hoy?',
    cuerpo: `Hoy no se registró nada en ${e.cuaderno?.nombre ?? 'el cuaderno'}. Toca y escríbelo o díctalo.`,
    url: '/?nuevo=1', acciones: [{ accion: 'registrar', titulo: 'Registrar gasto' }],
  };
}

/** Aviso de pedidos por cobrar de días anteriores (cuaderno de negocio). */
export function avisoPedidos(hoy: string, pendientes: { total: number; cantidad: number }): Aviso | null {
  if (!pendientes.cantidad) return null;
  return {
    tipo: 'pedidos', clave: `pedidos:${hoy}`, titulo: `${pendientes.cantidad} ${pendientes.cantidad === 1 ? 'pedido' : 'pedidos'} por cobrar`,
    cuerpo: `Suman ${cop(pendientes.total)} de días anteriores`, url: '/',
  };
}
