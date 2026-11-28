'use client';
// Interruptor (sí / no) con zona táctil de 44 px. Encendido va en el color de acción de la pestaña.
import { cx } from './botones';

export function Interruptor({ activo, onCambio, etiqueta, disabled, className }: {
  activo: boolean; onCambio: (v: boolean) => void;
  /** Qué enciende o apaga, para lectores de pantalla ("Disponible: Perro sencillo") */
  etiqueta: string; disabled?: boolean; className?: string;
}) {
  return (
    <button type="button" role="switch" aria-checked={activo} aria-label={etiqueta} title={etiqueta} disabled={disabled}
      onClick={e => { e.stopPropagation(); onCambio(!activo); }}
      className={cx('foco inline-flex h-11 w-[52px] shrink-0 items-center justify-center rounded-full disabled:pointer-events-none disabled:opacity-40', className)}>
      <span className={cx('relative h-7 w-12 rounded-full transition-colors duration-200', activo ? 'bg-accent-fill' : 'bg-surface-3')}>
        <span className={cx('absolute top-0.5 left-0.5 size-6 rounded-full bg-white shadow-[0_1px_3px_rgb(0_0_0/0.3)] transition-transform duration-200 ease-out', activo && 'translate-x-5')} />
      </span>
    </button>
  );
}
