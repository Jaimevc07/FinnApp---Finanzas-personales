'use client';
// Pastilla centrada con el mes seleccionado + flechas. Al tocarla abre la grilla de meses.
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { copCorto, delta } from '@/lib/formato';
import { diaSueldo, MESES, mesActual } from '@/lib/meses';
import { useDatos } from './proveedor';
import { cx } from './ui/botones';
import { Hoja } from './ui/hoja';
import { Insignia } from './ui/datos';

export function SelectorPeriodo({ className }: { className?: string }) {
  const { estado, periodoId, setPeriodoId, filas } = useDatos();
  const [abierto, setAbierto] = useState(false);
  const idx = estado.periodos.findIndex(p => p.id === periodoId);
  const p = estado.periodos[idx];
  const mover = (d: number) => {
    const n = estado.periodos[idx + d];
    if (n) setPeriodoId(n.id);
  };
  const anios = [...new Set(estado.periodos.map(x => x.id.slice(0, 4)))];
  const hoy = mesActual();
  // Año que se ve en el calendario: al abrir, el del mes elegido
  const [anio, setAnio] = useState(periodoId.slice(0, 4));
  const abrir = () => { setAnio((p?.id ?? periodoId).slice(0, 4) || anios[0]); setAbierto(true); };

  return (
    <div className={cx('flex items-center justify-center gap-2', className)}>
      <button type="button" onClick={() => mover(-1)} disabled={idx <= 0} aria-label="Mes anterior"
        className="foco grid size-9 place-items-center rounded-full text-ink-2 transition hover:bg-surface disabled:opacity-30">
        <ChevronLeft className="size-[18px]" />
      </button>
      <button
        type="button"
        onClick={abrir}
        className="foco inline-flex h-10 min-w-0 items-center gap-2 rounded-full border border-line bg-surface pr-2 pl-1.5 shadow-card transition hover:bg-surface-2"
        aria-haspopup="dialog"
      >
        <span className="grid size-7 place-items-center rounded-full bg-ink text-on-ink">
          <CalendarDays className="size-[14px]" />
        </span>
        <span className="truncate text-[13px] font-semibold">{p?.etiqueta ?? '—'}</span>
        {p && <Insignia tono="pos" className="hidden min-[380px]:inline-flex">Sueldo {diaSueldo(p.cobro)}</Insignia>}
        <ChevronDown className="size-4 text-muted" />
      </button>
      <button type="button" onClick={() => mover(1)} disabled={idx >= estado.periodos.length - 1} aria-label="Mes siguiente"
        className="foco grid size-9 place-items-center rounded-full text-ink-2 transition hover:bg-surface disabled:opacity-30">
        <ChevronRight className="size-[18px]" />
      </button>

      <Hoja siempreActiva abierta={abierto} onCerrar={() => setAbierto(false)} titulo="Elegir mes" subtitulo="Cada mes se cubre con el sueldo del mes anterior (el del día 30).">
        <div className="mb-3 flex items-center justify-between">
          <button type="button" onClick={() => setAnio(String(Number(anio) - 1))} disabled={anio <= anios[0]} aria-label="Año anterior"
            className="foco grid size-11 place-items-center rounded-full text-ink-2 transition hover:bg-surface-2 active:scale-[0.97] disabled:opacity-30">
            <ChevronLeft className="size-5" />
          </button>
          <p className="text-[18px] font-semibold tabular-nums" aria-live="polite">{anio}</p>
          <button type="button" onClick={() => setAnio(String(Number(anio) + 1))} disabled={anio >= anios[anios.length - 1]} aria-label="Año siguiente"
            className="foco grid size-11 place-items-center rounded-full text-ink-2 transition hover:bg-surface-2 active:scale-[0.97] disabled:opacity-30">
            <ChevronRight className="size-5" />
          </button>
        </div>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4" role="group" aria-label={`Meses de ${anio}`}>
          {MESES.map((nombre, i) => {
            const id = `${anio}-${String(i + 1).padStart(2, '0')}`;
            const x = estado.periodos.find(y => y.id === id);
            const f = filas.find(y => y.periodo.id === id);
            const sel = id === periodoId;
            const esHoy = id === hoy;
            if (!x) {
              return (
                <div key={id} className="flex min-h-[76px] flex-col items-center justify-center rounded-2xl border border-dashed border-line p-2 text-center" aria-label={`${nombre} ${anio}: fuera del plan`}>
                  <span className="text-[14px] font-semibold text-muted">{nombre}</span>
                  <span className="text-[11px] text-muted">Fuera del plan</span>
                </div>
              );
            }
            return (
              <button key={id} type="button" aria-pressed={sel} onClick={() => { setPeriodoId(id); setAbierto(false); }}
                aria-label={`${x.etiqueta}, sueldo ${diaSueldo(x.cobro)}${f ? `, ${f.flujo < 0 ? 'falta' : 'sobra'} ${delta(f.flujo)}` : ''}`}
                className={cx('foco relative flex min-h-[76px] flex-col items-center justify-center gap-0.5 rounded-2xl p-2 text-center transition active:scale-[0.97]',
                  sel ? 'bg-accent-soft ring-2 ring-accent' : 'bg-surface-2 hover:bg-surface-3')}>
                {esHoy && <span className="absolute top-1.5 right-2 text-[10px] font-bold text-accent-strong">Hoy</span>}
                <span className={cx('text-[15px] font-bold', sel && 'text-accent-strong')}>{nombre}</span>
                <span className="text-[11px] leading-tight text-muted">Sueldo {diaSueldo(x.cobro)}</span>
                {f && (
                  <span className={cx('text-[11px] font-semibold tabular-nums', f.flujo < 0 ? 'text-neg-text' : 'text-ink-2')}>
                    {f.flujo > 0 ? '+' : ''}{copCorto(f.flujo)}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <p className="py-3 text-[12px] text-muted">El valor bajo cada mes es lo que sobra (o falta): lo que entra menos lo que sale.</p>
      </Hoja>
    </div>
  );
}
