// Piezas del tablero estilo "billetera" (las baldosas de acción son BotonHeroe en heroe.tsx): mini-tarjetas
// de resumen, panel inferior y bolsillos (metas, categorías, listas). Grises planas sobre el fondo; el panel y las hojas en `panel`.
import Link from 'next/link';
import { Plus, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cx } from './botones';

/** Mini-tarjeta gris con título y filas etiqueta/valor (como "Earnings" y "Activity"). */
export function TarjetaMini({ titulo, children, href, etiqueta, className }: {
  titulo: string; children: ReactNode; href?: string; etiqueta?: string; className?: string;
}) {
  const clase = cx('foco flex min-h-[116px] min-w-0 flex-col rounded-[20px] bg-surface p-3.5 shadow-card transition', href && 'hover:bg-surface-2 active:scale-[0.98]', className);
  const contenido = (
    <>
      <span className="mb-2 block text-[14px] font-bold tracking-tight text-ink">{titulo}</span>
      <span className="flex flex-col gap-1">{children}</span>
    </>
  );
  return href
    ? <Link href={href} className={clase} aria-label={etiqueta}>{contenido}</Link>
    : <section className={clase} aria-label={etiqueta ?? titulo}>{contenido}</section>;
}

const TONO_VALOR = { pos: 'text-pos-text', neg: 'text-neg-text', ink: 'text-ink' } as const;

/** Fila de una mini-tarjeta: etiqueta gris (con tile de ícono opcional) y el valor en negrita. */
export function FilaMini({ etiqueta, valor, tono = 'ink', icono }: {
  etiqueta: ReactNode; valor: ReactNode; tono?: keyof typeof TONO_VALOR; icono?: ReactNode;
}) {
  return (
    <span className="flex min-w-0 items-center justify-between gap-2 text-[12.5px] leading-6">
      <span className="flex min-w-0 items-center gap-1.5 font-medium text-muted">
        {icono}
        <span className="truncate">{etiqueta}</span>
      </span>
      <span className={cx('shrink-0 font-bold tabular-nums', TONO_VALOR[tono])}>{valor}</span>
    </span>
  );
}

/** Panel blanco con las esquinas de arriba redondeadas que se monta sobre lo de arriba (la tarjeta del mes).
 *  En móvil llega hasta los bordes de la pantalla; en escritorio es solo una columna (sin fondo). */
export function PanelInferior({ titulo, accion, children, className, montado = true }: {
  titulo?: ReactNode; accion?: ReactNode; children: ReactNode; className?: string;
  /** Sube sobre el bloque anterior (para tapar la tarjeta asomada) */
  montado?: boolean;
}) {
  return (
    <section className={cx(
      // Llega hasta abajo, por detrás de la barra flotante (el main deja 84 px + el área segura)
      'relative -mx-4 -mb-[calc(84px+env(safe-area-inset-bottom))] min-h-[320px] rounded-t-[32px] bg-panel px-4 pt-5 pb-[calc(108px+env(safe-area-inset-bottom))] shadow-panel',
      'lg:mx-0 lg:mb-0 lg:min-h-0 lg:rounded-none lg:bg-transparent lg:p-0 lg:shadow-none',
      montado && '-mt-12 lg:mt-0',
      className,
    )}>
      {(titulo || accion) && (
        <div className="mb-3 flex items-center justify-between gap-3 px-0.5">
          {titulo && <h2 className="text-[17px] font-bold tracking-tight">{titulo}</h2>}
          {accion}
        </div>
      )}
      {children}
    </section>
  );
}

/** Rejilla de bolsillos: 2 columnas en el celular, 3 en escritorio. */
export function RejillaBolsillos({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx('grid grid-cols-2 gap-2 md:grid-cols-3', className)}>{children}</div>;
}

/** Bolsillo: ícono en círculo + nombre, un detalle pequeño ("↗ 80 % de la meta") y el monto grande. */
export function TarjetaBolsillo({ icono: Icono, nombre, detalle, valor, visual, onClick, href, etiqueta }: {
  icono: LucideIcon; nombre: string; detalle?: ReactNode; valor: ReactNode; visual?: ReactNode;
  onClick?: () => void; href?: string; etiqueta?: string;
}) {
  const clase = cx(
    'foco flex min-h-[128px] min-w-0 flex-col rounded-[20px] bg-surface p-3.5 text-left shadow-card transition',
    (onClick || href) && 'hover:bg-surface-2 active:scale-[0.98]',
  );
  const contenido = (
    <>
      <span className="flex min-w-0 items-center gap-2">
        <span className="grid size-7 shrink-0 place-items-center rounded-full bg-bg text-ink"><Icono className="size-[15px]" strokeWidth={2} /></span>
        <span className="truncate text-[14px] font-bold tracking-tight">{nombre}</span>
      </span>
      <span className="mt-auto block pt-3">
        {detalle && <span className="flex min-w-0 items-center gap-1 text-[12px] font-semibold">{detalle}</span>}
        <span className="mt-0.5 block truncate text-[21px] font-semibold tracking-[-0.03em]">{valor}</span>
        {visual && <span className="mt-2 block" aria-hidden>{visual}</span>}
      </span>
    </>
  );
  if (href) return <Link href={href} className={clase} aria-label={etiqueta}>{contenido}</Link>;
  if (onClick) return <button type="button" onClick={onClick} className={clase} aria-label={etiqueta}>{contenido}</button>;
  return <div className={clase} aria-label={etiqueta}>{contenido}</div>;
}

/** Último bolsillo de la rejilla: punteado con "+" para crear otro. */
export function BolsilloNuevo({ etiqueta, onClick, href }: { etiqueta: string; onClick?: () => void; href?: string }) {
  const clase = 'foco flex min-h-[128px] flex-col items-center justify-center gap-1.5 rounded-[20px] border-2 border-dashed border-line text-[13px] font-bold text-muted transition hover:border-surface-3 hover:text-ink';
  const contenido = <><Plus className="size-[22px]" strokeWidth={2} />{etiqueta}</>;
  return href
    ? <Link href={href} className={clase}>{contenido}</Link>
    : <button type="button" onClick={onClick} className={clase}>{contenido}</button>;
}

/** Monto con el $ pequeño arriba (para bolsillos y cifras sueltas): "$" + "4.000.000". */
export function MontoChico({ texto }: { texto: string }) {
  const m = texto.match(/^([−-]?)\$[\s ]?(.*)$/);
  if (!m) return <>{texto}</>;
  return <>{m[1]}<span className="relative top-[0.22em] mr-[2px] align-top text-[0.55em]">$</span>{m[2]}</>;
}
