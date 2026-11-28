// Cabecera de cada pestaña al estilo "tablero": etiqueta con tile de ícono, número enorme con su referencia
// en gris ("/ $5,8 M"), pastillas de dato con punto de color, dos botones en píldora y tarjetas de dato
// con número grande + unidad pequeña. Se apoya solo en tokens, así funciona igual en claro y oscuro.
import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { numero } from '@/lib/formato';
import type { ColorCategoria } from '@/lib/colores';
import { cx } from './botones';

/** Tile de ícono + nombre de lo que mide el número (como "Steps" en la referencia). */
export function EtiquetaHeroe({ icono: Icono, children, className }: { icono: LucideIcon; children: ReactNode; className?: string }) {
  return (
    <p className={cx('flex items-center gap-2.5 text-[15px] font-semibold text-ink', className)}>
      <span className="grano relative grid size-8 shrink-0 place-items-center rounded-[10px] bg-[linear-gradient(135deg,var(--fab-a),var(--fab-b))] text-[var(--fab-ink)] shadow-[inset_0_0_0_1px_var(--fab-borde),0_6px_16px_-6px_var(--accent)]" aria-hidden>
        <Icono className="size-4" strokeWidth={2.2} />
      </span>
      <span className="min-w-0">{children}</span>
    </p>
  );
}

/** El número protagonista: muy grande, con el $ pequeño arriba y la referencia en gris al lado ("/ $5,8 M plan"). */
export function CifraHeroe({ valor, de, negativo, className, etiqueta, sinMoneda }: {
  valor: number; de?: ReactNode; negativo?: boolean; className?: string;
  /** Para contar cosas (cuadernos, productos): sin el $ */
  sinMoneda?: boolean;
  /** Lectura completa para lectores de pantalla */
  etiqueta?: string;
}) {
  const neg = negativo ?? Math.round(valor) < 0;
  return (
    <p className={cx('flex flex-wrap items-baseline gap-x-2 gap-y-1', className)} aria-label={etiqueta}>
      <span className={cx('whitespace-nowrap text-[clamp(40px,13vw,60px)] font-extrabold leading-[0.95] tracking-[-0.04em] lg:text-[60px]', neg ? 'text-neg-text' : 'text-ink')}>
        {neg && <span aria-hidden>−</span>}
        {!sinMoneda && <span className="texto-ia mr-0.5 align-top text-[0.5em] leading-[1.3]">$</span>}
        {numero(valor)}
      </span>
      {de && <span className="text-[18px] font-semibold tracking-tight text-muted lg:text-[20px]">{de}</span>}
    </p>
  );
}

const PUNTOS = { pos: 'bg-pos', neg: 'bg-neg', accent: 'bg-accent', ink: 'bg-ink', muted: 'bg-muted' } as const;

/** Pastilla de dato: punto de color, valor en negrita y su referencia pequeña ("● 50/300 kcal"). */
export function ChipDato({ tono = 'ink', valor, de, titulo }: { tono?: keyof typeof PUNTOS; valor: ReactNode; de?: ReactNode; titulo?: string }) {
  return (
    <span title={titulo} className="inline-flex h-9 max-w-full items-center gap-2 rounded-full bg-surface-2 px-3 text-[14px] font-bold tabular-nums text-ink">
      <span className={cx('size-2 shrink-0 rounded-full', PUNTOS[tono])} aria-hidden />
      <span className="truncate">
        {valor}
        {de && <span className="text-[11px] font-medium text-muted">{de}</span>}
      </span>
    </span>
  );
}

export function FilaChips({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx('flex flex-wrap gap-2', className)}>{children}</div>;
}

/** Par de botones en píldora: el principal en `ink` (blanco en oscuro) y el otro en superficie con borde. */
export function AccionesHeroe({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx('grid auto-cols-fr grid-flow-col gap-3', className)}>{children}</div>;
}

const boton = 'foco inline-flex h-14 min-w-0 items-center justify-center gap-2 rounded-full px-4 text-[15px] font-semibold transition active:scale-[0.97] disabled:pointer-events-none disabled:opacity-40 [&_svg]:size-[18px] [&_svg]:shrink-0';

export function BotonHeroe({ variante = 'principal', icono: Icono, children, onClick, href, disabled, className }: {
  variante?: 'principal' | 'secundario'; icono?: LucideIcon; children: ReactNode; onClick?: () => void; href?: string; disabled?: boolean; className?: string;
}) {
  const clase = cx(boton, variante === 'principal' ? 'bg-ink text-on-ink hover:opacity-90' : 'border border-line bg-surface/80 text-ink shadow-card backdrop-blur-md hover:bg-surface-2', className);
  const contenido = <>{Icono && <Icono strokeWidth={2.2} />}<span className="truncate">{children}</span></>;
  return href
    ? <Link href={href} className={clase}>{contenido}</Link>
    : <button type="button" onClick={onClick} disabled={disabled} className={clase}>{contenido}</button>;
}

/** "$9,75 M" → ["$9,75", "M"]; "$750 mil" → ["$750", "mil"]; "$900" → ["$900", ""]. */
export function partirMonto(texto: string): [string, string] {
  const m = texto.match(/^(.*?)[\s  ]([^\s  ]+)$/);
  return m ? [m[1], m[2]] : [texto, ''];
}

/** Tarjeta de dato: título, subtítulo, número grande con unidad pequeña y un visual abajo a la derecha. */
export function TarjetaDato({ titulo, subtitulo, valor, unidad, tono, visual, href, onClick, activa, etiqueta, color }: {
  titulo: string; subtitulo?: ReactNode; valor: ReactNode; unidad?: ReactNode; tono?: 'pos' | 'neg';
  visual?: ReactNode; href?: string; onClick?: () => void; activa?: boolean; etiqueta?: string;
  /** Tono de la tarjeta: resplandor suave en la esquina (la barra se pinta con BarraDato color) */
  color?: ColorCategoria;
}) {
  const clase = cx(
    'grano foco group relative flex min-h-[148px] min-w-0 flex-col overflow-hidden rounded-3xl bg-surface p-4 text-left shadow-card transition active:scale-[0.98] lg:p-5',
    (href || onClick) && 'hover:-translate-y-0.5',
    activa && 'borde-ia',
  );
  const contenido = (
    <>
      {color && (
        <span aria-hidden className="pointer-events-none absolute -top-10 -right-10 size-32 rounded-full opacity-70 blur-2xl transition-opacity group-hover:opacity-100"
          style={{ background: `color-mix(in srgb, var(--cat-${color}-text) 28%, transparent)` }} />
      )}
      <span className="relative block truncate text-[14px] font-semibold text-ink">{titulo}</span>
      {subtitulo && <span className="relative mt-0.5 block truncate text-[12px] text-muted">{subtitulo}</span>}
      <span className="relative mt-auto flex items-baseline gap-1 pt-4">
        <span className={cx('truncate text-[28px] font-extrabold leading-none tracking-[-0.03em]', tono === 'neg' ? 'text-neg-text' : tono === 'pos' ? 'text-pos-text' : 'text-ink')}>{valor}</span>
        {unidad && <span className="shrink-0 text-[12px] font-semibold text-muted">{unidad}</span>}
      </span>
      {visual && <span className="relative mt-3 block" aria-hidden>{visual}</span>}
    </>
  );
  if (href) return <Link href={href} className={clase} aria-label={etiqueta}>{contenido}</Link>;
  if (onClick) return <button type="button" onClick={onClick} aria-pressed={activa} aria-label={etiqueta} className={clase}>{contenido}</button>;
  return <div className={clase} aria-label={etiqueta}>{contenido}</div>;
}

/** Barra fina para las tarjetas de dato (avance de 0 a 1). */
export function BarraDato({ valor, tono = 'accent', color }: { valor: number; tono?: 'accent' | 'pos' | 'neg' | 'ink'; color?: ColorCategoria }) {
  const p = Math.max(0, Math.min(1, valor)) * 100;
  const fondo = color ? '' : { accent: 'bg-accent', pos: 'bg-pos', neg: 'bg-neg', ink: 'bg-ink' }[tono];
  return (
    <span className="block h-1.5 w-full overflow-hidden rounded-full bg-surface-2">
      <span className={cx('block h-full rounded-full transition-[width] duration-500 ease-out', fondo)}
        style={{ width: `${p}%`, background: color ? `linear-gradient(90deg, color-mix(in srgb, var(--cat-${color}-text) 55%, transparent), var(--cat-${color}-text))` : undefined }} />
    </span>
  );
}
