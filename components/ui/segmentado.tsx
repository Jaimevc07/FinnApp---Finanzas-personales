'use client';
// Control segmentado de píldoras: la opción activa va en negro con texto blanco; las demás, en gris suave.
import { cx } from './botones';

export type OpcionSegmentado<T extends string> = { valor: T; etiqueta: string; tono?: 'pos' | 'neg' };

export function Segmentado<T extends string>({
  opciones, valor, onChange, etiqueta, className,
}: { opciones: OpcionSegmentado<T>[]; valor: T; onChange: (v: T) => void; etiqueta: string; className?: string }) {
  return (
    <div role="radiogroup" aria-label={etiqueta} className={cx('flex gap-1 rounded-full bg-surface-2 p-1', className)}>
      {opciones.map(o => {
        const activo = o.valor === valor;
        return (
          <button
            key={o.valor}
            type="button"
            role="radio"
            aria-checked={activo}
            onClick={() => onChange(o.valor)}
            className={cx(
              'foco inline-flex h-10 min-w-0 flex-1 items-center justify-center rounded-full px-2.5 text-[13px] font-semibold transition active:scale-[0.98]',
              activo ? 'bg-ink text-on-ink' : 'text-ink-2 hover:bg-surface-3',
            )}
          >
            <span className="truncate">{o.etiqueta}</span>
          </button>
        );
      })}
    </div>
  );
}
