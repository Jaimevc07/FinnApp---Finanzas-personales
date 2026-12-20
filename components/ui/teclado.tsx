'use client';
// Monto grande con teclado propio (no abre el del celular): para pasos como "¿Cuánto cada mes?".
// También acepta el teclado físico (números, Retroceso) cuando la pantalla tiene el foco.
import { Delete } from 'lucide-react';
import { useEffect } from 'react';
import { numero } from '@/lib/formato';
import { cx } from './botones';

const TECLAS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0'] as const;

export function TecladoMonto({ valor, onValor, tono = 'ink', etiqueta }: {
  valor: number; onValor: (v: number) => void;
  /** Color del número: neutro, gasto (rojo) o ingreso (verde) */
  tono?: 'ink' | 'neg' | 'pos';
  /** Qué se está escribiendo, para lectores de pantalla */
  etiqueta: string;
}) {
  const poner = (t: string) => {
    const txt = (String(Math.round(valor) || '') + t).replace(/^0+/, '').slice(0, 11);
    onValor(Number(txt) || 0);
  };
  const borrar = () => onValor(Math.floor(Math.round(valor) / 10));

  // Teclado físico (escritorio)
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) return;
      if (/^\d$/.test(e.key)) { e.preventDefault(); poner(e.key); }
      else if (e.key === 'Backspace') { e.preventDefault(); borrar(); }
    };
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  });

  return (
    <div>
      <p className={cx('py-2 text-center text-[44px] leading-tight font-semibold tracking-[-0.045em] tabular-nums', tono === 'neg' ? 'text-neg-text' : tono === 'pos' ? 'text-pos-text' : 'text-ink')}
        aria-live="polite" aria-label={`${etiqueta}: ${numero(valor)} pesos`}>
        <span className="relative top-[0.32em] mr-1 align-top text-[0.45em] tracking-normal">$</span>{numero(valor)}
      </p>
      <div className="mt-2 grid grid-cols-3 gap-1.5" role="group" aria-label="Teclado">
        {TECLAS.map(t => (
          <button key={t} type="button" onClick={() => poner(t)}
            className="foco h-[52px] rounded-2xl bg-surface text-[21px] font-bold transition active:scale-[0.97] active:bg-surface-2">
            {t}
          </button>
        ))}
        <button type="button" onClick={borrar} aria-label="Borrar un número"
          className="foco grid h-[52px] place-items-center rounded-2xl bg-surface transition active:scale-[0.97] active:bg-surface-2">
          <Delete className="size-6" />
        </button>
      </div>
    </div>
  );
}
