'use client';
// Inicio · Fijos del mes: lo que sale y lo que entra igual cada mes, en dos listas del más caro al más barato.
// Reemplaza los bolsillos (las metas siguen en /plan).
import { ArrowDownLeft, ArrowUpRight, ChevronDown, ChevronRight, CircleCheck } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { useDatos } from './proveedor';
import { PanelInferior } from './ui/baldosas';
import { cx } from './ui/botones';
import { EmojiApple } from './ui/emoji';
import { esFlexible, realPorRubro, recibidoPorRubro, seccionDe, valorCelda } from '@/lib/calculos';
import { conSigno, hoyISO } from '@/lib/formato';
import { emojiRubro } from '@/lib/iconos';
import { claveCelda, type Estado, type Rubro } from '@/lib/tipos';

/** Cuántas filas se ven antes de "Ver N más" */
const VISIBLES = 5;

type Fijo = { rubro: Rubro; categoria: string; valor: number; listo: boolean; dia: number | null };

/** Rubros fijos del mes con valor: gastos que se repiten y no son flexibles ni semi-fijos (arriendo, cuotas,
 *  suscripciones) e ingresos que se repiten (sueldos). */
export function fijosDelMes(e: Estado, mes: string) {
  const recibido = recibidoPorRubro(e, mes);
  const egresos: Fijo[] = [];
  const ingresos: Fijo[] = [];
  for (const r of e.rubros) {
    if (!r.recurrente) continue;
    // Las celdas "auto" de una deuda en dólares son el saldo que queda, no la cuota del mes
    if (e.valores[claveCelda(r.id, mes)]?.auto) continue;
    const valor = valorCelda(e, r, mes);
    if (valor <= 0) continue;
    const seccion = seccionDe(e, r);
    const cat = e.categorias.find(c => c.id === r.categoria_id);
    const categoria = cat?.nombre ?? '';
    if (seccion === 'ingreso') {
      if (r.por_dia) continue; // el ingreso diario cambia con los días del mes
      ingresos.push({ rubro: r, categoria, valor, dia: r.dia_pago ?? null, listo: (recibido.get(r.id)?.real ?? 0) >= valor });
    } else if ((seccion === 'operativo' || seccion === 'deuda') && !esFlexible(e, r)
      // "Semi-fijo" (café, almuerzos) cambia de un mes a otro: solo entra si el rubro se marcó «Fijo»
      && (r.control === 'fijo' || cat?.control !== 'Semi-fijo')) {
      egresos.push({ rubro: r, categoria, valor, dia: r.dia_pago ?? null, listo: realPorRubro(e, mes, r.id) >= valor });
    }
  }
  const orden = (a: Fijo, b: Fijo) => b.valor - a.valor || a.rubro.nombre.localeCompare(b.rubro.nombre);
  return { egresos: egresos.sort(orden), ingresos: ingresos.sort(orden) };
}

export function FijosInicio({ children, montado = true }: { children?: React.ReactNode; montado?: boolean }) {
  const { estado, periodoId } = useDatos();
  const { egresos, ingresos } = fijosDelMes(estado, periodoId);
  const vacio = egresos.length === 0 && ingresos.length === 0;

  return (
    <PanelInferior titulo="Fijos del mes" montado={montado} plano={!montado}
      accion={<Link href="/presupuesto" className="foco -my-2 inline-flex h-11 items-center rounded-full px-2 text-[13px] font-semibold text-muted hover:text-ink">Ver presupuesto</Link>}>
      {vacio ? (
        <Link href="/presupuesto" className="foco block rounded-[20px] border-2 border-dashed border-line p-5 text-center transition hover:border-surface-3">
          <span className="block text-[14px] font-bold">Aún no hay gastos fijos en este mes</span>
          <span className="mt-1 block text-[12px] text-muted">Marquen como «Fijo» el arriendo, los servicios o las cuotas en el presupuesto y aparecen aquí.</span>
        </Link>
      ) : (
        <div className="flex flex-col gap-6">
          <GrupoFijos tipo="egreso" titulo="Salen cada mes" items={egresos} />
          <GrupoFijos tipo="ingreso" titulo="Entran cada mes" items={ingresos} />
        </div>
      )}
      {children}
    </PanelInferior>
  );
}

/** Grupo estilo Ajustes de iPhone: cabecera en mayúsculas grises con el total y una lista de filas de una línea. */
function GrupoFijos({ tipo, titulo, items }: { tipo: 'ingreso' | 'egreso'; titulo: string; items: Fijo[] }) {
  const [todos, setTodos] = useState(false);
  if (items.length === 0) return null;
  const total = items.reduce((s, x) => s + x.valor, 0);
  const vistos = todos ? items : items.slice(0, VISIBLES);
  const resto = items.length - VISIBLES;
  const Flecha = tipo === 'ingreso' ? ArrowDownLeft : ArrowUpRight;

  return (
    <section aria-label={`${titulo}: ${items.length}`}>
      <div className="flex items-baseline justify-between gap-3 px-4 pb-[7px]">
        <h3 className="flex items-center gap-1 text-[12px] font-medium tracking-[0.04em] text-muted uppercase">
          <Flecha className="size-3" strokeWidth={2.4} aria-hidden />
          {titulo} · {items.length}
        </h3>
        <span className={cx('text-[13px] font-semibold whitespace-nowrap tabular-nums', tipo === 'ingreso' ? 'text-pos-text' : 'text-ink-2')}>
          {conSigno(total, tipo)}
        </span>
      </div>
      <ul className="overflow-hidden rounded-2xl bg-surface">
        {vistos.map((x, i) => <FilaFijo key={x.rubro.id} x={x} tipo={tipo} primera={i === 0} />)}
      </ul>
      {resto > 0 && (
        <button type="button" onClick={() => setTodos(t => !t)} aria-expanded={todos}
          className="foco mt-0.5 flex h-9 items-center gap-0.5 rounded-full px-4 text-[12.5px] font-medium text-muted transition hover:text-ink">
          {todos ? 'Ver menos' : `Ver ${resto} más`}
          <ChevronDown className={cx('size-3.5 transition', todos && 'rotate-180')} aria-hidden />
        </button>
      )}
    </section>
  );
}

const TONO_ESTADO = { ok: 'text-pos-text', vencido: 'text-neg-text', pronto: 'text-warn-text' } as const;

/** Estado con palabras: pagado (o llegó), vencido, hoy / en N días (hasta 3). Lo demás, sin etiqueta. */
function estadoDe(x: Fijo, tipo: 'ingreso' | 'egreso', mes: string): { texto: string; tono: keyof typeof TONO_ESTADO } | null {
  if (x.listo) return { texto: tipo === 'ingreso' ? 'Llegó' : 'Pagado', tono: 'ok' };
  const hoy = hoyISO();
  if (!x.dia || !hoy.startsWith(mes)) return mes < hoy.slice(0, 7) ? { texto: tipo === 'ingreso' ? 'No llegó' : 'Sin pagar', tono: 'vencido' } : null;
  const [a, m] = mes.split('-').map(Number);
  const faltan = Math.min(x.dia, new Date(a, m, 0).getDate()) - Number(hoy.slice(8, 10));
  if (faltan < 0) return { texto: tipo === 'ingreso' ? 'Atrasado' : 'Vencido', tono: 'vencido' };
  if (faltan === 0) return { texto: 'Hoy', tono: 'pronto' };
  if (faltan <= 3) return { texto: `En ${faltan} ${faltan === 1 ? 'día' : 'días'}`, tono: 'pronto' };
  return null;
}

/** Fila de una línea (52 px): emoji suelto de 22 px, nombre, estado (✓ Pagado · Vencido · En 2 días), monto en gris y chevron. El hilo de 0,5 px empieza donde
 *  empieza el texto, como en iOS. Tocarla abre el registro ya lleno con lo que falta de ese rubro en el mes. */
function FilaFijo({ x, tipo, primera }: { x: Fijo; tipo: 'ingreso' | 'egreso'; primera: boolean }) {
  const { estado, periodoId, abrirRegistro, puedeEditar } = useDatos();
  const cat = estado.categorias.find(c => c.id === x.rubro.categoria_id);
  const emoji = emojiRubro(x.rubro, cat);
  const estadoFila = estadoDe(x, tipo, periodoId);
  const detalle = [x.categoria, x.dia ? `día ${x.dia}` : null, estadoFila?.texto.toLowerCase()].filter(Boolean).join(', ');
  const registrar = () => {
    const hecho = tipo === 'ingreso' ? 0 : realPorRubro(estado, periodoId, x.rubro.id);
    abrirRegistro({
      tipo, valor: Math.round(x.valor > hecho ? x.valor - hecho : x.valor), descripcion: x.rubro.nombre,
      categoria: cat?.nombre ?? x.categoria, rubro_id: x.rubro.id, mes: periodoId, fecha: hoyISO(),
    });
  };
  const contenido = (
    <>
      <EmojiApple emoji={emoji} className="size-[22px] text-[19px]" />
      <span className={cx('flex min-w-0 flex-1 items-center gap-2 self-stretch py-[11px] pr-3.5', !primera && 'shadow-[inset_0_0.5px_0_var(--surface-3)]')}>
        <span className="min-w-0 flex-1 truncate text-[15px] font-medium">{x.rubro.nombre}</span>
        {estadoFila && (
          <span className={cx('flex shrink-0 items-center gap-1 text-[12px] font-semibold whitespace-nowrap', TONO_ESTADO[estadoFila.tono])}>
            {estadoFila.tono === 'ok' ? <CircleCheck className="size-3.5" strokeWidth={2.6} aria-hidden /> : <span className="size-1.5 rounded-full bg-current" aria-hidden />}
            {estadoFila.texto}
          </span>
        )}
        <span className={cx('shrink-0 text-[15px] font-medium whitespace-nowrap tabular-nums', x.listo ? 'text-muted/70' : 'text-muted')}>{conSigno(x.valor, tipo)}</span>
        {puedeEditar && <ChevronRight className="size-[15px] shrink-0 text-muted/50" strokeWidth={2.6} aria-hidden />}
      </span>
    </>
  );
  const clase = 'flex min-h-[52px] w-full items-center gap-3 pl-3.5 text-left';
  return (
    <li>
      {puedeEditar ? (
        <button type="button" onClick={registrar} aria-label={`${x.rubro.nombre}, ${conSigno(x.valor, tipo)}, ${detalle}. Registrar`}
          className={cx(clase, 'foco transition hover:bg-surface-2 active:bg-surface-2')}>{contenido}</button>
      ) : (
        <div className={clase} aria-label={`${x.rubro.nombre}, ${conSigno(x.valor, tipo)}, ${detalle}`}>{contenido}</div>
      )}
    </li>
  );
}
