'use client';
// Pastilla centrada con el mes seleccionado + flechas (o solo la pastilla). Al tocarla abre la hoja con dos ruedas,
// Mes y Año, como la fecha del celular (docs/plans/propuestas-elegir-mes-2.html, propuesta 6).
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { copCorto } from '@/lib/formato';
import { diaSueldo, MESES, mesActual } from '@/lib/meses';
import { useDatos } from './proveedor';
import { cx } from './ui/botones';
import { Hoja } from './ui/hoja';

/** `pastilla`: solo la pastilla gris (sin flechas), para ponerla al lado de otra cosa (carrusel de Inicio). */
export function SelectorPeriodo({ className, pastilla }: { className?: string; pastilla?: boolean }) {
  const { estado, periodoId, setPeriodoId } = useDatos();
  const [abierto, setAbierto] = useState(false);
  const idx = estado.periodos.findIndex(p => p.id === periodoId);
  const p = estado.periodos[idx];
  const mover = (d: number) => {
    const n = estado.periodos[idx + d];
    if (n) setPeriodoId(n.id);
  };
  const abrir = () => setAbierto(true);

  return (
    <div className={cx('flex items-center gap-0.5', !pastilla && 'justify-center', className)}>
      {pastilla && (
        <button type="button" onClick={abrir} aria-haspopup="dialog"
          aria-label={p ? `${p.etiqueta}, sueldo ${diaSueldo(p.cobro)}. Elegir mes` : 'Elegir mes'}
          className="foco relative inline-flex h-9 min-w-0 items-center gap-1.5 rounded-full bg-surface py-1 pr-1 pl-3 shadow-card transition after:absolute after:-inset-y-1 after:inset-x-0 hover:bg-surface-2">
          <CalendarDays className="size-4 shrink-0 text-ink-2" aria-hidden />
          <span className="truncate text-[13px] font-bold text-ink">{p?.etiqueta ?? '—'}</span>
          {p && <span className="hidden truncate text-[12px] text-muted min-[380px]:inline">· Sueldo {diaSueldo(p.cobro)}</span>}
          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-panel shadow-card" aria-hidden><ChevronDown className="size-3.5" /></span>
        </button>
      )}
      {/* Sutil: sin borde ni sombra, todo en gris salvo el mes; las zonas táctiles siguen de 44 px */}
      {!pastilla && <>
      <button type="button" onClick={() => mover(-1)} disabled={idx <= 0} aria-label="Mes anterior"
        className="foco grid size-11 place-items-center rounded-full text-muted transition hover:bg-surface-2/70 hover:text-ink disabled:opacity-30">
        <ChevronLeft className="size-[18px]" />
      </button>
      <button
        type="button"
        onClick={abrir}
        className="foco inline-flex h-11 min-w-0 items-center gap-1.5 rounded-full px-3 transition hover:bg-surface-2/70"
        aria-haspopup="dialog"
        aria-label={p ? `${p.etiqueta}, sueldo ${diaSueldo(p.cobro)}. Elegir mes` : 'Elegir mes'}
      >
        <CalendarDays className="size-4 shrink-0 text-muted" aria-hidden />
        <span className="truncate text-[14px] font-semibold text-ink">{p?.etiqueta ?? '—'}</span>
        {p && <span className="hidden truncate text-[12px] text-muted min-[380px]:inline">· Sueldo {diaSueldo(p.cobro)}</span>}
        <ChevronDown className="size-3.5 shrink-0 text-muted" aria-hidden />
      </button>
      <button type="button" onClick={() => mover(1)} disabled={idx >= estado.periodos.length - 1} aria-label="Mes siguiente"
        className="foco grid size-11 place-items-center rounded-full text-muted transition hover:bg-surface-2/70 hover:text-ink disabled:opacity-30">
        <ChevronRight className="size-[18px]" />
      </button>
      </>}

      <HojaRuedas abierta={abierto} onCerrar={() => setAbierto(false)} />
    </div>
  );
}

const MESES_LARGOS = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
/** Alto de cada renglón de la rueda (px): la franja negra del centro mide lo mismo */
const FILA = 46;

/** Hoja con dos ruedas (Mes y Año): lo que queda en la franja negra es el borrador; «Listo» lo aplica. */
function HojaRuedas({ abierta, onCerrar }: { abierta: boolean; onCerrar: () => void }) {
  const { estado, periodoId, setPeriodoId, filas } = useDatos();
  const anios = [...new Set(estado.periodos.map(x => x.id.slice(0, 4)))];
  const hoy = mesActual();
  const [anio, setAnio] = useState(periodoId.slice(0, 4));
  const [mes, setMes] = useState(Number(periodoId.slice(5, 7)) - 1);
  const ruedaMes = useRef<HTMLDivElement>(null);
  const ruedaAnio = useRef<HTMLDivElement>(null);

  /** Gira una rueda hasta el renglón i (sin animación al abrir) */
  const girar = useCallback((el: HTMLDivElement | null, i: number, suave = true) => {
    el?.scrollTo({ top: i * FILA, behavior: suave && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto' });
  }, []);

  // Al abrir: el mes elegido en la franja
  useEffect(() => {
    if (!abierta) return;
    const a = periodoId.slice(0, 4), m = Number(periodoId.slice(5, 7)) - 1;
    setAnio(a); setMes(m);
    const t = requestAnimationFrame(() => { girar(ruedaMes.current, m, false); girar(ruedaAnio.current, Math.max(0, anios.indexOf(a)), false); });
    return () => cancelAnimationFrame(t);
  }, [abierta]); // eslint-disable-line react-hooks/exhaustive-deps

  const id = `${anio}-${String(mes + 1).padStart(2, '0')}`;
  const periodo = estado.periodos.find(x => x.id === id);
  const fila = filas.find(x => x.periodo.id === id);
  const valor = (pid: string) => filas.find(x => x.periodo.id === pid)?.flujo;

  /** Lleva el borrador a un mes del plan (atajos): mueve las dos ruedas */
  const ir = (pid: string) => {
    const a = pid.slice(0, 4), m = Number(pid.slice(5, 7)) - 1;
    setAnio(a); setMes(m);
    girar(ruedaMes.current, m); girar(ruedaAnio.current, anios.indexOf(a));
  };
  const idx = estado.periodos.findIndex(x => x.id === id);
  const vecino = (d: number) => {
    // Desde un mes fuera del plan, el vecino es el más cercano en esa dirección
    if (idx >= 0) return estado.periodos[idx + d]?.id;
    return d > 0 ? estado.periodos.find(x => x.id > id)?.id : [...estado.periodos].reverse().find(x => x.id < id)?.id;
  };
  const anterior = vecino(-1), siguiente = vecino(1);

  return (
    <Hoja siempreActiva abierta={abierta} onCerrar={onCerrar} titulo="Elegir mes" subtitulo="Gira las ruedas o usa un atajo."
      pie={
        <button type="button" disabled={!periodo} onClick={() => { if (periodo) { setPeriodoId(periodo.id); onCerrar(); } }}
          className="foco h-[52px] w-full rounded-full bg-ink text-[15px] font-extrabold text-on-ink transition active:scale-[0.98] disabled:opacity-40">
          {periodo ? 'Listo' : 'Este mes no está en el plan'}
        </button>
      }>
      {/* Lectura del mes que está en la franja */}
      <div className="flex items-center justify-between gap-3 rounded-[22px] bg-surface px-4 py-3.5" aria-live="polite">
        <div className="min-w-0">
          <p className="truncate text-[17px] font-bold tracking-[-0.02em]">{MESES_LARGOS[mes]} {anio}</p>
          <p className="truncate text-[12px] text-muted">
            {periodo ? <>Sueldo {diaSueldo(periodo.cobro)}{id === hoy && ' · mes en curso'}</> : 'Fuera del plan'}
          </p>
        </div>
        {fila && (
          <p className={cx('shrink-0 text-right text-[17px] font-bold tracking-[-0.02em] tabular-nums', fila.flujo < 0 ? 'text-neg-text' : 'text-ink')}>
            {fila.flujo > 0 ? '+' : ''}{copCorto(fila.flujo)}
            <span className="block text-[11.5px] font-medium text-muted">{fila.flujo < 0 ? 'falta' : 'sobra'}</span>
          </p>
        )}
      </div>

      {/* Ruedas: la franja negra marca lo elegido; el borde se desvanece con una máscara */}
      <div className="relative mt-3.5 grid grid-cols-[1.4fr_1fr] gap-2" style={{ height: FILA * 5 }}>
        <span className="pointer-events-none absolute inset-x-0 rounded-2xl bg-ink" style={{ top: FILA * 2, height: FILA }} aria-hidden />
        <Rueda refRueda={ruedaMes} etiqueta="Mes" cantidad={12} activo={mes} onCambio={setMes}
          renglon={(i, sel) => {
            const pid = `${anio}-${String(i + 1).padStart(2, '0')}`;
            const v = valor(pid);
            const enPlan = estado.periodos.some(x => x.id === pid);
            return (
              <span className="flex w-full items-center justify-between gap-2 px-4">
                <span className={cx(sel ? 'font-extrabold' : 'font-semibold', !enPlan && !sel && 'text-muted')}>{sel ? MESES_LARGOS[i] : MESES[i]}</span>
                <span className={cx('text-[12px] font-bold tabular-nums', sel ? 'text-on-ink/80' : v !== undefined && v < 0 ? 'text-neg-text' : 'text-muted')}>
                  {v === undefined ? (enPlan ? '' : 'Fuera') : `${v > 0 ? '+' : ''}${copCorto(v)}`}
                </span>
              </span>
            );
          }} />
        <Rueda refRueda={ruedaAnio} etiqueta="Año" cantidad={anios.length} activo={Math.max(0, anios.indexOf(anio))} onCambio={i => setAnio(anios[i])}
          renglon={(i, sel) => <span className={cx('w-full text-center tabular-nums', sel ? 'font-extrabold' : 'font-semibold')}>{anios[i]}</span>} />
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5 pb-1">
        {estado.periodos.some(x => x.id === hoy) && <Atajo onClick={() => ir(hoy)} activo={id === hoy}>Mes en curso</Atajo>}
        {anterior && <Atajo onClick={() => ir(anterior)}><ChevronLeft className="size-4" /> Anterior</Atajo>}
        {siguiente && <Atajo onClick={() => ir(siguiente)}>Siguiente <ChevronRight className="size-4" /></Atajo>}
      </div>
    </Hoja>
  );
}

function Atajo({ onClick, activo, children }: { onClick: () => void; activo?: boolean; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={activo}
      className={cx('foco inline-flex h-10 items-center gap-1 rounded-full px-3.5 text-[12.5px] font-bold transition active:scale-[0.97]',
        activo ? 'bg-ink text-on-ink' : 'bg-surface text-ink-2 hover:bg-surface-2')}>
      {children}
    </button>
  );
}

/**
 * Una rueda: lista con desplazamiento que encaja renglón a renglón (scroll-snap). Lo que queda en el centro es lo
 * elegido; también se puede tocar un renglón o usar las flechas del teclado.
 */
function Rueda({ refRueda, etiqueta, cantidad, activo, onCambio, renglon }: {
  refRueda: React.RefObject<HTMLDivElement | null>; etiqueta: string; cantidad: number; activo: number;
  onCambio: (i: number) => void; renglon: (i: number, sel: boolean) => ReactNode;
}) {
  const ir = (i: number) => {
    const n = Math.min(cantidad - 1, Math.max(0, i));
    refRueda.current?.scrollTo({ top: n * FILA, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    onCambio(n);
  };
  return (
    <div ref={refRueda} role="listbox" aria-label={etiqueta} tabIndex={0}
      onScroll={e => { const n = Math.round(e.currentTarget.scrollTop / FILA); if (n !== activo && n >= 0 && n < cantidad) onCambio(n); }}
      onKeyDown={e => {
        if (e.key === 'ArrowDown') { e.preventDefault(); ir(activo + 1); }
        if (e.key === 'ArrowUp') { e.preventDefault(); ir(activo - 1); }
      }}
      className="foco sin-barra relative snap-y snap-mandatory overflow-y-auto overscroll-contain rounded-2xl [mask-image:linear-gradient(transparent,#000_32%,#000_68%,transparent)]"
      style={{ paddingBlock: FILA * 2 }}>
      {Array.from({ length: cantidad }, (_, i) => (
        <button key={i} type="button" role="option" aria-selected={i === activo} tabIndex={-1} onClick={() => ir(i)}
          className={cx('flex w-full snap-center items-center text-[17px] transition-colors', i === activo ? 'text-on-ink' : 'text-ink-2')}
          style={{ height: FILA }}>
          {renglon(i, i === activo)}
        </button>
      ))}
    </div>
  );
}
