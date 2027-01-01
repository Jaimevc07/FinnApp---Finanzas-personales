'use client';
// Resumen de Inicio: el mes en pastilla y, sobre el fondo de la app (sin tarjeta), lo que les queda y
// solo «Entró +…» y «Salió −…». (Antes fue un carrusel y luego una tarjeta negra.)
import { Eye, EyeOff } from 'lucide-react';
import { useDatos } from './proveedor';
import { SelectorPeriodo } from './selector-periodo';
import { cx } from './ui/botones';
import { planVsReal } from '@/lib/calculos';
import { cifra, copCorto } from '@/lib/formato';

export function ResumenInicio() {
  const { estado, fila, periodoId, oculto, alternarOculto } = useDatos();
  if (!fila) return null;

  const real = planVsReal(estado, periodoId, fila);
  const mes = fila.periodo.etiqueta;
  const mesLargo = new Date(Number(periodoId.slice(0, 4)), Number(periodoId.slice(5, 7)) - 1, 1).toLocaleString('es-CO', { month: 'long' });
  const balance = real.ingresos - real.egresos;
  const negativo = Math.round(balance) < 0;

  return (
    <section aria-label="Resumen del mes">
      <SelectorPeriodo pastilla />

      <article aria-label={`${mes}: entró ${cifra(real.ingresos)} pesos y salió ${cifra(real.egresos)}`}
        className="mt-4 flex flex-col px-1">
        <p className="truncate text-[14px] font-semibold text-muted first-letter:uppercase">{negativo ? `Falta en ${mesLargo}` : `Les queda en ${mesLargo}`}</p>
        <div className="mt-1 flex min-w-0 items-center gap-1">
          <p className={cx('min-w-0 truncate text-[clamp(42px,13vw,56px)] leading-[1.05] font-semibold tracking-[-0.045em] tabular-nums', negativo ? 'text-neg-text' : 'text-ink')}>
            {negativo && '−'}<span className="relative top-[0.32em] mr-[3px] align-top text-[0.42em] tracking-normal">$</span>{cifra(Math.abs(balance))}
          </p>
          {/* Ojito sutil al final del valor: oculta los montos en toda la app (se recuerda en el dispositivo) */}
          <button type="button" onClick={alternarOculto} aria-pressed={oculto}
            aria-label={oculto ? 'Mostrar los valores' : 'Ocultar los valores'} title={oculto ? 'Mostrar los valores' : 'Ocultar los valores'}
            className="foco grid size-11 shrink-0 place-items-center rounded-full text-muted transition hover:bg-surface hover:text-ink active:scale-[0.94]">
            {oculto ? <EyeOff className="size-[18px]" strokeWidth={1.8} /> : <Eye className="size-[18px]" strokeWidth={1.8} />}
          </button>
        </div>
        <p className="mt-2 flex items-center justify-between gap-3 text-[13px] text-muted">
          <span className="min-w-0 truncate">Entró <span className="font-bold text-pos-text tabular-nums">+{copCorto(real.ingresos)}</span></span>
          <span className="shrink-0 whitespace-nowrap">Salió <span className="font-bold text-neg-text tabular-nums">−{copCorto(real.egresos)}</span></span>
        </p>
      </article>
    </section>
  );
}
