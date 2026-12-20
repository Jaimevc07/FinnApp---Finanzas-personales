// Cabecera de cada pestaña: etiqueta gris, número enorme en peso medio con su referencia ("/ $5,8 M"),
// nota con ⓘ, pastillas de dato con punto de color, botones en píldora y tarjetas de dato grises planas.
// Se apoya solo en tokens, así funciona igual en claro y oscuro.
import Link from 'next/link';
import { Info, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { numero } from '@/lib/formato';
import type { ColorCategoria } from '@/lib/colores';
import { cx } from './botones';

/** Nombre de lo que mide el número, en gris y sin adornos (como "Total Balance" en la referencia). */
export function EtiquetaHeroe({ children, className }: { icono?: LucideIcon; children: ReactNode; className?: string }) {
  return <p className={cx('text-[14px] font-medium text-muted', className)}>{children}</p>;
}

/** El número protagonista: enorme, en peso medio, con el $ pequeño arriba y la referencia en gris al lado ("/ $5,8 M"). */
export function CifraHeroe({ valor, de, negativo, className, etiqueta, sinMoneda, compacta }: {
  valor: number; de?: ReactNode; negativo?: boolean; className?: string;
  /** Más pequeña (36–48 px), para la tarjeta negra de Inicio */
  compacta?: boolean;
  /** Para contar cosas (cuadernos, productos): sin el $ */
  sinMoneda?: boolean;
  /** Lectura completa para lectores de pantalla */
  etiqueta?: string;
}) {
  const neg = negativo ?? Math.round(valor) < 0;
  return (
    <p className={cx('flex flex-wrap items-baseline gap-x-2 gap-y-1', className)} aria-label={etiqueta}>
      <span className={cx('whitespace-nowrap font-semibold leading-[1.02] tracking-[-0.045em]', compacta ? 'text-[clamp(36px,11vw,48px)] lg:text-[48px]' : 'text-[clamp(42px,14vw,60px)] lg:text-[60px]', neg ? 'text-neg-text' : 'text-ink')}>
        {neg && <span aria-hidden>−</span>}
        {!sinMoneda && <span className="relative top-[0.32em] mr-[3px] align-top text-[0.42em] tracking-normal">$</span>}
        {numero(valor)}
      </span>
      {de && <span className="text-[17px] font-semibold tracking-tight text-muted lg:text-[19px]">{de}</span>}
    </p>
  );
}

/** Nota gris bajo el número ("Gastaron el 74 % de lo que entró ⓘ"). Con `info`, el ⓘ despliega de dónde sale. */
export function NotaHeroe({ children, info, className }: { children: ReactNode; info?: ReactNode; className?: string }) {
  if (!info) return <p className={cx('text-[13px] font-medium text-muted', className)}>{children}</p>;
  return (
    <details className={cx('group text-[13px] font-medium text-muted', className)}>
      <summary className="foco -my-2 inline-flex min-h-11 cursor-pointer list-none items-center gap-1.5 rounded-lg [&::-webkit-details-marker]:hidden">
        {children} <Info className="size-3.5 shrink-0" aria-label="De dónde sale" />
      </summary>
      <p className="mt-1 max-w-[46ch] rounded-2xl bg-surface p-3 text-[12px] leading-relaxed text-ink-2">{info}</p>
    </details>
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

/** Fila de acciones en baldosas (ícono arriba, etiqueta abajo). Con 4 se reparte como en Inicio. */
export function AccionesHeroe({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx('grid auto-cols-fr grid-flow-col gap-2', className)}>{children}</div>;
}

const boton = 'foco flex h-[76px] min-w-0 flex-col items-center justify-center gap-2 rounded-[20px] bg-surface px-2 text-[13px] font-semibold text-ink shadow-card transition hover:bg-surface-2 active:scale-[0.96] disabled:pointer-events-none disabled:opacity-40 [&_svg]:size-5 [&_svg]:shrink-0';

/** Baldosa de acción del héroe. `variante` se conserva por compatibilidad: todas se ven iguales (grises planas). */
export function BotonHeroe({ icono: Icono, children, onClick, href, disabled, className }: {
  variante?: 'principal' | 'secundario'; icono?: LucideIcon; children: ReactNode; onClick?: () => void; href?: string; disabled?: boolean; className?: string;
}) {
  const clase = cx(boton, className);
  const contenido = <>{Icono && <Icono strokeWidth={2} />}<span className="max-w-full truncate">{children}</span></>;
  return href
    ? <Link href={href} className={clase}>{contenido}</Link>
    : <button type="button" onClick={onClick} disabled={disabled} className={clase}>{contenido}</button>;
}

/** Fila de acciones en pastillas pequeñas ("+ Ingreso", "↗ Deudas"), para la tarjeta oscura de Inicio. */
export function FilaPastillas({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx('flex flex-wrap gap-2', className)}>{children}</div>;
}

/** Pastilla de acción: 36 px de alto a la vista, con la zona táctil ampliada a 44 px. */
export function PastillaHeroe({ icono: Icono, children, onClick, href }: {
  icono?: LucideIcon; children: ReactNode; onClick?: () => void; href?: string;
}) {
  const clase = "foco relative inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-surface px-3.5 text-[13px] font-semibold text-ink shadow-card transition hover:bg-surface-2 active:scale-[0.96] after:absolute after:inset-x-0 after:-inset-y-1 after:content-[''] [&_svg]:size-4 [&_svg]:shrink-0";
  const contenido = <>{Icono && <Icono strokeWidth={2.2} />}{children}</>;
  return href
    ? <Link href={href} className={clase}>{contenido}</Link>
    : <button type="button" onClick={onClick} className={clase}>{contenido}</button>;
}

/** "$9,75 M" → ["$9,75", "M"]; "$750 mil" → ["$750", "mil"]; "$900" → ["$900", ""]. */
export function partirMonto(texto: string): [string, string] {
  const m = texto.match(/^(.*?)[\s  ]([^\s  ]+)$/);
  return m ? [m[1], m[2]] : [texto, ''];
}

/** Tarjeta de dato (gris plana): título, subtítulo, número grande con unidad pequeña y un visual abajo. */
export function TarjetaDato({ titulo, subtitulo, valor, unidad, tono, visual, href, onClick, activa, etiqueta, nota }: {
  titulo: string; subtitulo?: ReactNode; valor: ReactNode; unidad?: ReactNode; tono?: 'pos' | 'neg';
  /** Línea pequeña bajo el número (p. ej. la comparación con el mes anterior) */
  nota?: ReactNode;
  visual?: ReactNode; href?: string; onClick?: () => void; activa?: boolean; etiqueta?: string;
  /** Se conserva por compatibilidad: el color va en la barra (BarraDato color) */
  color?: ColorCategoria;
}) {
  const clase = cx(
    'foco group relative flex min-h-[148px] min-w-0 flex-col overflow-hidden rounded-[20px] bg-surface p-4 text-left shadow-card transition active:scale-[0.98] lg:p-5',
    (href || onClick) && 'hover:bg-surface-2',
    activa && 'ring-2 ring-ink',
  );
  const contenido = (
    <>
      <span className="relative block truncate text-[14px] font-semibold text-ink">{titulo}</span>
      {subtitulo && <span className="relative mt-0.5 block truncate text-[12px] text-muted">{subtitulo}</span>}
      <span className="relative mt-auto flex items-baseline gap-1 pt-3">
        <span className={cx('truncate text-[26px] font-semibold leading-none tracking-[-0.035em]', tono === 'neg' ? 'text-neg-text' : tono === 'pos' ? 'text-pos-text' : 'text-ink')}>{valor}</span>
        {unidad && <span className="shrink-0 text-[12px] font-semibold text-muted">{unidad}</span>}
      </span>
      {nota && <span className="relative mt-1.5 block truncate text-[11px] font-semibold">{nota}</span>}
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
    <span className="block h-1 w-full overflow-hidden rounded-full bg-surface-2">
      <span className={cx('block h-full rounded-full transition-[width] duration-500 ease-out', fondo)}
        style={{ width: `${p}%`, background: color ? `linear-gradient(90deg, color-mix(in srgb, var(--cat-${color}-text) 55%, transparent), var(--cat-${color}-text))` : undefined }} />
    </span>
  );
}
