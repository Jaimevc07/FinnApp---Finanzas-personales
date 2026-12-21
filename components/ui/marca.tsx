// Marca de FinnApp (propuesta 1 · "Bloque", ver docs/branding/logotipo-finnapp.pdf).
// Símbolo: la F de barras redondeadas con la moneda al pie. Siempre en negro o blanco, nunca en color.
import { cx } from './botones';

/** Solo la F con moneda, en currentColor (lienzo 64×64, como docs/branding/logo-finnapp.svg). */
export function Simbolo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="currentColor" className={cx('size-6', className)} aria-hidden>
      <rect x="13" y="9" width="12.5" height="46" rx="6.25" />
      <rect x="13" y="9" width="35" height="12.5" rx="6.25" />
      <rect x="13" y="27.5" width="24" height="12.5" rx="6.25" />
      <circle cx="46.5" cy="48.5" r="6.75" />
    </svg>
  );
}

const TAMANOS = {
  xs: 'size-4 rounded-[4px] [&>svg]:size-[11px]',
  sm: 'size-8 rounded-lg [&>svg]:size-[22px]',
  md: 'size-10 rounded-[10px] [&>svg]:size-7',
  lg: 'size-16 rounded-2xl [&>svg]:size-11',
  /** Círculo de 44 px, del tamaño del avatar (pre-vista de cuadernos). */
  circulo: 'size-11 rounded-full [&>svg]:size-7',
} as const;

/** El símbolo dentro de su cuadro (= ícono de la app). Negro en claro, blanco en oscuro. */
export function Marca({ tamano = 'md', className }: { tamano?: keyof typeof TAMANOS; className?: string }) {
  return (
    <span className={cx('grid shrink-0 place-items-center bg-ink text-on-ink', TAMANOS[tamano], className)} aria-hidden>
      <Simbolo />
    </span>
  );
}

/** La palabra: "Finn" en tinta y "App" en el mismo peso pero en gris. */
export function Palabra({ className }: { className?: string }) {
  return (
    <span className={cx('font-extrabold tracking-[-0.04em] whitespace-nowrap', className)}>
      Finn<span className="text-muted">App</span>
    </span>
  );
}

export const LEMA = 'Finanzas personales y negocios';

/**
 * Logotipo completo. `horizontal`: cuadro + palabra (barra lateral, recibo).
 * `vertical`: cuadro arriba, palabra y lema debajo (inicio de sesión, invitaciones).
 */
export function Logotipo({ forma = 'horizontal', lema, className }: { forma?: 'horizontal' | 'vertical'; lema?: boolean; className?: string }) {
  if (forma === 'vertical') {
    return (
      <span className={cx('flex flex-col items-center text-center', className)}>
        <Marca tamano="lg" />
        <Palabra className="mt-4 text-[30px] leading-none" />
        {lema && <span className="mt-2 text-[13px] font-semibold text-muted">{LEMA}</span>}
      </span>
    );
  }
  return (
    <span className={cx('flex items-center gap-2.5', className)}>
      <Marca tamano="md" />
      <span className="min-w-0">
        <Palabra className="block text-[22px] leading-none" />
        {lema && <span className="mt-1 block truncate text-[11px] font-semibold text-muted">{LEMA}</span>}
      </span>
    </span>
  );
}
