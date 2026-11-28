'use client';
// Elegir una fecha: botón con la fecha en palabras + atajos (Hoy, Ayer) y un calendario del mes que se despliega.
// Las fechas van y vienen como texto ISO (2026-11-26), igual que el input nativo que reemplaza.
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { fechaLarga, hoyISO } from '@/lib/formato';
import { cx } from './botones';

const MESES_LARGOS = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const DIAS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

const iso = (a: number, m: number, d: number) => `${a}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
function sumarDias(fecha: string, n: number) {
  const [a, m, d] = fecha.split('-').map(Number);
  const x = new Date(a, m - 1, d + n);
  return iso(x.getFullYear(), x.getMonth(), x.getDate());
}

export function Calendario({ id, valor, onValor }: { id?: string; valor: string; onValor: (fecha: string) => void }) {
  const hoy = hoyISO();
  const ayer = sumarDias(hoy, -1);
  const valida = /^\d{4}-\d{2}-\d{2}$/.test(valor) ? valor : hoy;
  const [abierto, setAbierto] = useState(false);
  // Mes que se está viendo en el calendario (puede ser distinto al de la fecha elegida)
  const [vista, setVista] = useState(() => ({ a: Number(valida.slice(0, 4)), m: Number(valida.slice(5, 7)) - 1 }));
  useEffect(() => {
    setVista({ a: Number(valida.slice(0, 4)), m: Number(valida.slice(5, 7)) - 1 });
  }, [valida]);

  const moverMes = (n: number) => setVista(v => {
    const x = new Date(v.a, v.m + n, 1);
    return { a: x.getFullYear(), m: x.getMonth() };
  });

  const diasMes = new Date(vista.a, vista.m + 1, 0).getDate();
  const vacios = (new Date(vista.a, vista.m, 1).getDay() + 6) % 7; // la semana empieza el lunes
  const etiqueta = valida === hoy ? 'Hoy' : valida === ayer ? 'Ayer' : null;

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="flex min-w-0 gap-2">
        <button id={id} type="button" aria-expanded={abierto} onClick={() => setAbierto(a => !a)}
          className="foco flex h-[52px] min-w-0 flex-1 items-center gap-2.5 rounded-[18px] bg-surface-2 px-3.5 text-left transition hover:bg-surface-3">
          <CalendarDays className="size-4 shrink-0 text-muted" aria-hidden />
          <span className="min-w-0 flex-1 truncate text-[14px] font-semibold">
            {etiqueta && <span className="text-accent-strong">{etiqueta} · </span>}
            {fechaLarga(valida)}
          </span>
          <ChevronDown className={cx('size-4 shrink-0 text-muted transition', abierto && 'rotate-180')} aria-hidden />
        </button>
        {[{ f: hoy, t: 'Hoy' }, { f: ayer, t: 'Ayer' }].map(x => (
          <button key={x.t} type="button" aria-pressed={valida === x.f} onClick={() => { onValor(x.f); setAbierto(false); }}
            className={cx('foco h-[52px] shrink-0 rounded-[18px] px-3.5 text-[13px] font-semibold transition active:scale-[0.97]',
              valida === x.f ? 'bg-accent-soft text-accent-strong ring-2 ring-accent' : 'bg-surface-2 text-ink-2 hover:bg-surface-3')}>
            {x.t}
          </button>
        ))}
      </div>

      {abierto && (
        <div className="rounded-2xl bg-surface-2 p-3">
          <div className="mb-2 flex items-center justify-between">
            <button type="button" onClick={() => moverMes(-1)} aria-label="Mes anterior"
              className="foco grid size-11 place-items-center rounded-full text-ink-2 transition hover:bg-surface-3 active:scale-[0.97]">
              <ChevronLeft className="size-5" />
            </button>
            <p className="text-[14px] font-semibold" aria-live="polite">{MESES_LARGOS[vista.m]} {vista.a}</p>
            <button type="button" onClick={() => moverMes(1)} aria-label="Mes siguiente"
              className="foco grid size-11 place-items-center rounded-full text-ink-2 transition hover:bg-surface-3 active:scale-[0.97]">
              <ChevronRight className="size-5" />
            </button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center" role="group" aria-label={`${MESES_LARGOS[vista.m]} ${vista.a}`}>
            {DIAS.map((d, i) => <span key={i} className="pb-1 text-[11px] font-semibold text-muted" aria-hidden>{d}</span>)}
            {Array.from({ length: vacios }, (_, i) => <span key={`v${i}`} />)}
            {Array.from({ length: diasMes }, (_, i) => {
              const f = iso(vista.a, vista.m, i + 1);
              const elegido = f === valida;
              const esHoy = f === hoy;
              return (
                <button key={f} type="button" aria-pressed={elegido} aria-label={fechaLarga(f)}
                  onClick={() => { onValor(f); setAbierto(false); }}
                  className={cx('foco mx-auto grid size-10 place-items-center rounded-full text-[13px] tabular-nums transition active:scale-[0.97]',
                    elegido ? 'bg-accent-fill font-bold text-accent-ink'
                      : esHoy ? 'font-bold text-accent-strong ring-1 ring-accent hover:bg-surface-3'
                      : 'text-ink hover:bg-surface-3')}>
                  {i + 1}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
