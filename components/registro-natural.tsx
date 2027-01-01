'use client';
// Registro en lenguaje natural: la caja "¿Qué pasó?" (con dictado por voz) que colorea lo que entendió, "Para hoy"
// (pagos e ingresos de estos días, de un toque) y la vista previa en forma de tiquete. Cada pastilla de la vista
// previa lleva al campo para corregirlo.
import { ArrowDownLeft, ArrowUpRight, Banknote, CalendarDays, ChevronDown, CreditCard, Landmark, Tag, TriangleAlert, type LucideIcon } from 'lucide-react';
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { detectarComercio, type Comercio } from '@/lib/comercios';
import type { Marca, TipoMarca } from '@/lib/interpretar';
import { recibidoPorRubro } from '@/lib/calculos';
import { estadoPago } from '@/lib/pagos';
import { conSigno, cop, fechaCorta, hoyISO, usd } from '@/lib/formato';
import { usePagosHoy } from './pagos';
import { useDatos } from './proveedor';
import { cx } from './ui/botones';
import { LogoComercio } from './ui/logo-comercio';
import { BotonMicrofono, useDictado } from './ui/microfono';

const EJEMPLOS = ['Compré 54.000 en el Ara para el hogar', 'Me pagaron el sueldo', 'Pagué Spotify', 'Tanqueé 80 mil en Terpel con la tarjeta'];
const EJEMPLOS_NEGOCIO = ['Compré 120 mil de pan en el Éxito', 'Pagué la luz 180 mil', 'Me prestaron 500 mil'];

/** Fondo de cada tipo de marca (la letra la pone el campo de texto, encima). */
const FONDO_MARCA: Record<TipoMarca | 'ingreso', string> = {
  monto: 'bg-neg-soft shadow-[0_0_0_2px_var(--neg-soft)]', ingreso: 'bg-pos-soft shadow-[0_0_0_2px_var(--pos-soft)]',
  comercio: 'bg-warn-soft shadow-[0_0_0_2px_var(--warn-soft)]', categoria: 'bg-accent-soft shadow-[0_0_0_2px_var(--accent-soft)]',
  medio: 'bg-surface-3 shadow-[0_0_0_2px_var(--surface-3)]', fecha: 'bg-[var(--cat-cielo-soft)] shadow-[0_0_0_2px_var(--cat-cielo-soft)]',
};
const NOMBRE_MARCA: Record<TipoMarca, string> = { monto: 'monto', comercio: 'comercio', categoria: 'categoría', medio: 'medio', fecha: 'fecha' };
// Mismo tamaño, relleno y fuente en el campo y en la capa de colores, para que calcen letra por letra
const TEXTO_CAJA = 'py-3.5 pr-16 pl-4 text-[17px] leading-[1.55] font-semibold';

/**
 * Caja grande para escribir (o dictar) lo que pasó. Mientras se escribe, detrás del texto se colorea lo que la app
 * entendió (monto, comercio, categoría, medio, fecha). Crece con el texto. Enter guarda.
 */
export function CajaFrase({ valor, onCambio, esNegocio, autoFocus, marcas = [], ingreso }: {
  valor: string; onCambio: (texto: string) => void; esNegocio?: boolean; autoFocus?: boolean;
  /** Partes entendidas (lib/interpretar.ts › marcasFrase) */
  marcas?: Marca[];
  /** El monto se colorea en verde si es un ingreso */
  ingreso?: boolean;
}) {
  const caja = useRef<HTMLTextAreaElement>(null);
  const capa = useRef<HTMLDivElement>(null);
  const voz = useDictado(onCambio);
  // La caja crece con el texto (y la capa de colores la sigue)
  useLayoutEffect(() => {
    const el = caja.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.max(92, el.scrollHeight)}px`;
  }, [valor]);

  const trozos: ReactNode[] = [];
  let i = 0;
  for (const m of marcas) {
    if (m.inicio > i) trozos.push(valor.slice(i, m.inicio));
    trozos.push(<mark key={m.inicio} className={cx('rounded-[6px] text-transparent [box-decoration-break:clone]', FONDO_MARCA[m.tipo === 'monto' && ingreso ? 'ingreso' : m.tipo])}>{valor.slice(m.inicio, m.fin)}</mark>);
    i = m.fin;
  }
  trozos.push(valor.slice(i) + '\n');
  const tipos = [...new Set(marcas.map(m => m.tipo))];

  return (
    <div className="min-w-0">
      <label htmlFor="r-frase" className="mb-1.5 block text-[12px] font-semibold text-muted">¿Qué pasó? Escríbelo como lo dirías</label>
      <div className="relative rounded-[20px] border border-transparent bg-surface-2 transition-colors focus-within:border-accent focus-within:bg-panel">
        <div ref={capa} aria-hidden className={cx('pointer-events-none absolute inset-0 overflow-hidden break-words whitespace-pre-wrap text-transparent', TEXTO_CAJA)}>
          {trozos}
        </div>
        <textarea
          id="r-frase" ref={caja} value={valor} rows={2} maxLength={200} autoFocus={autoFocus}
          onChange={e => onCambio(e.target.value)}
          onScroll={e => { if (capa.current) capa.current.scrollTop = e.currentTarget.scrollTop; }}
          onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }}
          placeholder={voz.escuchando ? 'Escuchando…' : esNegocio ? 'Ej: compré 120 mil de pan en el Éxito' : 'Ej: compré 54.000 en el Ara para el hogar'}
          enterKeyHint="done" autoComplete="off" autoCapitalize="sentences" spellCheck={false}
          className={cx('relative block w-full resize-none overflow-hidden rounded-[20px] bg-transparent text-ink outline-none placeholder:font-normal placeholder:text-muted', TEXTO_CAJA)}
        />
        {voz.disponible && (
          <span className="absolute right-3 bottom-3">
            <BotonMicrofono escuchando={voz.escuchando} onIniciar={() => { caja.current?.focus(); voz.iniciar(); }} onDetener={voz.detener} />
          </span>
        )}
      </div>
      {voz.error && <p role="alert" className="mt-1.5 text-[12px] font-semibold text-warn-text">{voz.error}</p>}
      {/* Qué significa cada color (solo los que aparecen) */}
      {tipos.length > 0 && (
        <p className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-ink-2" aria-label="Lo que se entendió">
          {tipos.map(t => <span key={t} className={cx('rounded-[6px] px-1.5 py-0.5', FONDO_MARCA[t === 'monto' && ingreso ? 'ingreso' : t].split(' ')[0])}>{NOMBRE_MARCA[t]}</span>)}
        </p>
      )}
    </div>
  );
}

/** Ejemplos tocables para empezar (cuando no hay nada "Para hoy"). */
export function EjemplosFrase({ onElegir, esNegocio }: { onElegir: (texto: string) => void; esNegocio?: boolean }) {
  return (
    <div className="flex flex-wrap gap-1.5" aria-label="Ejemplos">
      {(esNegocio ? EJEMPLOS_NEGOCIO : EJEMPLOS).map(x => (
        <button key={x} type="button" onClick={() => onElegir(x)}
          className="foco inline-flex min-h-9 items-center rounded-full bg-surface px-3 text-[12px] font-semibold text-ink-2 shadow-card transition hover:bg-surface-2 active:scale-[0.97]">
          {x}
        </button>
      ))}
    </div>
  );
}

/**
 * "Para hoy": los pagos que vencen (o vencieron) en estos días y los ingresos que deben llegar, con un botón para
 * registrarlos de un toque ("Pagar", "Ya llegó") y deshacer desde el aviso.
 */
export function ParaHoy() {
  const { estado, registrarMovimiento, borrarMovimiento, avisar, puedeEditar } = useDatos();
  const { pagos } = usePagosHoy();
  const [enCurso, setEnCurso] = useState<number | null>(null);
  const mes = hoyISO().slice(0, 7);
  const lista = pagos.filter(p => !p.pagado && p.faltan !== null && p.faltan <= 3 && p.faltan >= (p.ingreso ? -3 : -31));
  if (!lista.length || !puedeEditar) return null;
  const pendientes = recibidoPorRubro(estado, mes);

  async function registrar(p: (typeof lista)[number]) {
    const monto = Math.round(pendientes.get(p.rubro.id)?.pendiente || p.valor);
    setEnCurso(p.rubro.id);
    try {
      const id = await registrarMovimiento({
        tipo: p.ingreso ? 'ingreso' : 'egreso', valor: monto, descripcion: p.rubro.nombre, categoria: p.categoria,
        medio: 'Débito / transferencia', fecha: hoyISO(), mes, tarjeta_id: null, rubro_id: p.rubro.id,
      });
      avisar(`${p.rubro.nombre}: ${p.ingreso ? 'recibido' : 'pagado'} ${cop(monto)}`, id ? {
        etiqueta: 'Deshacer', fn: () => { borrarMovimiento(id).then(() => avisar('Listo, se deshizo')).catch(() => {}); },
      } : undefined);
    } catch { /* aviso ya mostrado */ } finally {
      setEnCurso(null);
    }
  }

  return (
    <section aria-label="Para hoy">
      <p className="mb-2 text-[12px] font-semibold text-muted">Para hoy</p>
      <ul className="flex flex-col gap-1.5">
        {lista.map(p => {
          const est = estadoPago(p);
          const comercio = p.rubro.icono ? null : detectarComercio(p.rubro.nombre);
          const tono = p.ingreso ? 'bg-surface' : (p.faltan ?? 0) < 0 ? 'bg-neg-soft' : p.faltan === 0 ? 'bg-warn-soft' : 'bg-surface';
          return (
            <li key={p.rubro.id} className={cx('flex items-center gap-3 rounded-2xl p-2.5 pl-3', tono)}>
              {comercio ? <LogoComercio comercio={comercio} tamano="sm" className="size-9! rounded-xl!" /> : (
                <span className={cx('grid size-9 shrink-0 place-items-center rounded-xl text-[13px] font-extrabold tabular-nums', p.ingreso ? 'bg-pos-soft text-pos-text' : 'bg-panel')}>
                  {p.ingreso ? <ArrowDownLeft className="size-4" /> : p.dia}
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-bold">{p.rubro.nombre}</span>
                <span className={cx('block truncate text-[12px] font-semibold', est.tono === 'neg' ? 'text-neg-text' : est.tono === 'warn' ? 'text-warn-text' : 'text-muted')}>
                  {est.texto} · <span className="tabular-nums">{cop(p.valor)}</span>
                </span>
              </span>
              <button type="button" onClick={() => registrar(p)} disabled={enCurso === p.rubro.id}
                aria-label={p.ingreso ? `Registrar que llegó ${p.rubro.nombre}` : `Registrar el pago de ${p.rubro.nombre}`}
                className={cx('foco relative h-9 shrink-0 rounded-full px-3.5 text-[12px] font-extrabold transition after:absolute after:-inset-1 active:scale-[0.96] disabled:opacity-50',
                  p.ingreso ? 'bg-pos-soft text-pos-text ring-1 ring-pos/30' : 'bg-ink text-on-ink')}>
                {enCurso === p.rubro.id ? '…' : p.ingreso ? 'Ya llegó' : 'Pagar'}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

const ICONO_MEDIO: Record<string, LucideIcon> = { 'Débito / transferencia': Landmark, Efectivo: Banknote, 'Tarjeta de crédito': CreditCard };
const CORTO_MEDIO: Record<string, string> = { 'Débito / transferencia': 'Débito', Efectivo: 'Efectivo', 'Tarjeta de crédito': 'Tarjeta' };

export type CampoRegistro = 'valor' | 'tipo' | 'categoria' | 'fecha' | 'medio';

/** El tiquete con lo que se entendió: logo, descripción, monto con signo y pastillas para corregir. */
export function VistaPrevia({
  tipo, valor, valorUsd, valorDelPlan, descripcion, comercio, icono: Icono, colorCategoria, categoria, item, fecha, medio, tarjeta,
  faltaCategoria, detalles, onCampo, onDetalles,
}: {
  tipo: 'ingreso' | 'egreso'; valor: number; valorUsd: number | null; valorDelPlan: boolean; descripcion: string;
  comercio: Comercio | null; icono: LucideIcon; colorCategoria?: string; categoria: string; item?: string; fecha: string;
  medio: string; tarjeta?: string; faltaCategoria: boolean; detalles: boolean;
  onCampo: (c: CampoRegistro) => void; onDetalles: () => void;
}) {
  const ingreso = tipo === 'ingreso';
  const Medio = ICONO_MEDIO[medio] ?? Landmark;
  return (
    <section aria-label="Así quedaría el movimiento" aria-live="polite" className="min-w-0 rounded-[20px] bg-surface p-4 shadow-card">
      <div className="flex min-w-0 items-center gap-3">
        {comercio ? <LogoComercio comercio={comercio} tamano="lg" /> : (
          <span data-cat={ingreso ? undefined : colorCategoria}
            className={cx('grid size-14 shrink-0 place-items-center rounded-[18px]', ingreso ? 'bg-pos-soft text-pos-text' : 'bg-surface-2 text-ink-2')}>
            <Icono className="size-6" strokeWidth={1.9} />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-[16px] font-bold tracking-tight">{descripcion || (ingreso ? 'Ingreso' : 'Gasto')}</p>
          <p className="truncate text-[12px] text-muted">{[categoria, item].filter(Boolean).join(' · ') || 'Sin categoría'}</p>
        </div>
        <div className="shrink-0 text-right">
          {valor > 0 ? (
            <>
              <p className={cx('text-[20px] leading-tight font-bold tracking-tight whitespace-nowrap', ingreso ? 'text-pos-text' : 'text-neg-text')}>{conSigno(valor, tipo)}</p>
              {valorUsd !== null && <p className="text-[11px] text-muted">{usd(valorUsd)} con la TRM</p>}
              {valorDelPlan && <p className="text-[11px] text-muted">Del presupuesto</p>}
            </>
          ) : (
            <button type="button" onClick={() => onCampo('valor')}
              className="foco inline-flex min-h-9 items-center gap-1 rounded-full bg-warn-soft px-3 text-[12px] font-bold text-warn-text">
              <TriangleAlert className="size-3.5" /> Falta el monto
            </button>
          )}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5 border-t border-dashed border-line pt-3">
        <Pastilla onClick={() => onCampo('tipo')} icono={ingreso ? ArrowDownLeft : ArrowUpRight} tono={ingreso ? 'pos' : 'neg'}>{ingreso ? 'Ingreso' : 'Egreso'}</Pastilla>
        <Pastilla onClick={() => onCampo('categoria')} icono={faltaCategoria ? TriangleAlert : Tag} tono={faltaCategoria ? 'warn' : undefined}>
          {faltaCategoria ? `Revisa la categoría: ${categoria}` : item ?? categoria}
        </Pastilla>
        <Pastilla onClick={() => onCampo('fecha')} icono={CalendarDays}>{fecha === hoyISO() ? 'Hoy' : fechaCorta(fecha)}</Pastilla>
        <Pastilla onClick={() => onCampo('medio')} icono={Medio}>{tarjeta ?? CORTO_MEDIO[medio] ?? medio}</Pastilla>
      </div>

      <button type="button" onClick={onDetalles} aria-expanded={detalles}
        className="foco mt-2 -mb-1 inline-flex min-h-10 items-center gap-1 rounded-full px-1 text-[13px] font-semibold text-ink-2 hover:text-ink lg:hidden">
        {detalles ? 'Ocultar detalles' : 'Ajustar detalles'} <ChevronDown className={cx('size-4 transition-transform', detalles && 'rotate-180')} />
      </button>
    </section>
  );
}

function Pastilla({ icono: Icono, children, onClick, tono }: { icono: LucideIcon; children: React.ReactNode; onClick: () => void; tono?: 'pos' | 'neg' | 'warn' }) {
  return (
    <button type="button" onClick={onClick}
      className={cx('foco inline-flex min-h-9 max-w-full items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold transition active:scale-[0.97]',
        tono === 'pos' ? 'bg-pos-soft text-pos-text' : tono === 'neg' ? 'bg-neg-soft text-neg-text' : tono === 'warn' ? 'bg-warn-soft text-warn-text' : 'bg-surface-2 text-ink-2 hover:bg-surface-3')}>
      <Icono className="size-3.5 shrink-0" aria-hidden />
      <span className="truncate">{children}</span>
    </button>
  );
}
