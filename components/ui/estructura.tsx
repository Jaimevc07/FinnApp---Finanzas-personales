// Estructura de pantalla: encabezado, tarjetas y estados vacíos.
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cx } from './botones';

/** Encabezado de cada vista: botón izquierdo, título + subtítulo y botones a la derecha.
 *  Con `centrado`, el título va en el medio y sin subtítulo (como las apps de billetera). */
export function EncabezadoPantalla({
  titulo, subtitulo, izquierda, derecha, className, centrado, enTarjeta,
}: {
  titulo: string; subtitulo?: ReactNode; izquierda?: ReactNode; derecha?: ReactNode; className?: string; centrado?: boolean;
  /** Dentro de una tarjeta (la zona oscura de Inicio): sin el margen del área segura, lo pone la tarjeta */
  enTarjeta?: boolean;
}) {
  if (centrado) {
    return (
      <header className={cx('grid grid-cols-[1fr_auto_1fr] items-center gap-2 pb-1', enTarjeta ? 'pt-0' : 'pt-[max(env(safe-area-inset-top),12px)] lg:pt-8', className)}>
        <div className="flex min-w-0 items-center">{izquierda}</div>
        <h1 className="max-w-[52vw] truncate text-center text-[17px] font-bold tracking-tight lg:text-[20px]">{titulo}</h1>
        <div className="flex min-w-0 items-center justify-end">{derecha}</div>
      </header>
    );
  }
  return (
    <header className={cx('flex items-center gap-3 pt-[max(env(safe-area-inset-top),16px)] pb-2 lg:pt-8', className)}>
      {izquierda}
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-[22px] font-bold leading-tight tracking-tight lg:text-[26px]">{titulo}</h1>
        {subtitulo && <p className="mt-0.5 truncate text-[12px] text-muted lg:text-[13px]">{subtitulo}</p>}
      </div>
      {derecha && <div className="flex shrink-0 items-center gap-2">{derecha}</div>}
    </header>
  );
}

/** Contenedor estándar: gris plano sobre el fondo. */
export function Tarjeta({
  titulo, subtitulo, accion, children, className, sinPadding, ancha,
}: {
  titulo?: ReactNode; subtitulo?: ReactNode; accion?: ReactNode; children: ReactNode; className?: string; sinPadding?: boolean;
  /** En el celular casi toca los bordes de la pantalla y su relleno es menor (listas largas como el presupuesto) */
  ancha?: boolean;
}) {
  return (
    <section className={cx('min-w-0 rounded-3xl bg-surface shadow-card', !sinPadding && (ancha ? 'px-3 pt-4 pb-3 sm:p-5 lg:p-6' : 'p-5 lg:p-6'), ancha && '-mx-3 sm:mx-0', className)}>
      {(titulo || accion) && (
        <div className={cx('mb-4 flex items-start justify-between gap-3', sinPadding && 'px-5 pt-5 lg:px-6 lg:pt-6')}>
          <div className="min-w-0">
            {titulo && <h2 className="text-[16px] font-bold tracking-tight">{titulo}</h2>}
            {subtitulo && <p className="mt-0.5 text-[12px] text-muted">{subtitulo}</p>}
          </div>
          {accion}
        </div>
      )}
      {children}
    </section>
  );
}

/** Estado vacío: ícono suave, una frase y la acción para resolverlo. */
export function Vacio({ icono: Icono, titulo, texto, accion }: { icono: LucideIcon; titulo: string; texto?: string; accion?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-4 py-8 text-center">
      <span className="mb-3 grid size-12 place-items-center rounded-2xl bg-surface-2 text-muted">
        <Icono className="size-[22px]" strokeWidth={1.8} />
      </span>
      <p className="text-[14px] font-semibold">{titulo}</p>
      {texto && <p className="mt-1 max-w-xs text-[13px] text-muted">{texto}</p>}
      {accion && <div className="mt-4">{accion}</div>}
    </div>
  );
}

/** Esqueleto de carga con la forma del contenido. */
export function Esqueleto({ className }: { className?: string }) {
  return <div className={cx('animate-pulse rounded-3xl bg-surface-2', className)} />;
}
