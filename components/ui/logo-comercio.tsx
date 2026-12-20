// Logo de un comercio o suscripción: la imagen propia (public/comercios/), el logo libre (Simple Icons, CC0) en
// blanco sobre su color de marca, o un monograma ("A" de Ara) cuando no hay ninguno de los dos. El color de marca solo identifica el comercio: nunca dice
// si la plata entra o sale (eso lo dicen el signo y el verde o rojo del monto).
import type { Comercio } from '@/lib/comercios';
import { LOGOS } from '@/lib/logos-marcas';
import { cx } from './botones';

const TAMANOS = {
  /** Mini-tarjetas (18 px) */
  xs: { caja: 'size-[18px] rounded-md', logo: 'size-[11px]', letra: 'text-[8px]' },
  /** Pastillas y filas compactas (28 px) */
  sm: { caja: 'size-7 rounded-[9px]', logo: 'size-4', letra: 'text-[11px]' },
  /** Filas de movimientos (44 px, igual que el tile de ícono) */
  md: { caja: 'size-11 rounded-2xl', logo: 'size-[22px]', letra: 'text-[15px]' },
  /** Vista previa del registro (56 px) */
  lg: { caja: 'size-14 rounded-[18px]', logo: 'size-7', letra: 'text-[19px]' },
} as const;

/** Blanco o casi negro según lo claro del fondo (para los logos sin color de letra propio). */
function tintaSobre(hex: string): string {
  const n = parseInt(hex.replace('#', ''), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  const l = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return l > 0.62 ? '#111113' : '#ffffff';
}

export function LogoComercio({ comercio, tamano = 'md', className }: { comercio: Comercio; tamano?: keyof typeof TAMANOS; className?: string }) {
  const t = TAMANOS[tamano];
  const logo = comercio.logo ? LOGOS[comercio.logo] : undefined;
  const tinta = comercio.tinta ?? tintaSobre(comercio.color);
  return (
    <span
      role="img"
      aria-label={comercio.nombre}
      title={comercio.nombre}
      className={cx('grid shrink-0 place-items-center overflow-hidden shadow-[inset_0_0_0_1px_rgb(255_255_255/0.08)]', t.caja, className)}
      style={{ background: comercio.color, color: tinta }}
    >
      {comercio.imagen ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`/comercios/${comercio.imagen}`} alt="" className="size-full object-contain" loading="lazy" decoding="async" />
      ) : logo ? (
        <svg viewBox="0 0 24 24" className={t.logo} fill="currentColor" aria-hidden><path d={logo.path} /></svg>
      ) : (
        <span className={cx('font-extrabold leading-none tracking-tight', t.letra)} aria-hidden>{comercio.sigla ?? comercio.nombre[0]}</span>
      )}
    </span>
  );
}
