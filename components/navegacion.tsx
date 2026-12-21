'use client';
// Barra lateral (escritorio) y barra flotante con el botón de registrar (móvil).
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ArrowLeftRight, BookOpen, Calculator, ChevronsUpDown, ClipboardList, Eye, House, Package, Plus, QrCode, RefreshCw, Settings, ShoppingBasket, Store, Target, type LucideIcon } from 'lucide-react';
import { usePedidos } from './negocio/pedidos';
import { useFinanzas } from './proveedor';
import { cx } from './ui/botones';
import { Logotipo } from './ui/marca';
import { tonoDeRuta } from '@/lib/tono';

type Destino = { href: string; etiqueta: string; corta: string; icono: LucideIcon };

export const DESTINOS: Destino[] = [
  { href: '/', etiqueta: 'Inicio', corta: 'Inicio', icono: House },
  { href: '/presupuesto', etiqueta: 'Presupuesto', corta: 'Presupuesto', icono: Calculator },
  { href: '/movimientos', etiqueta: 'Movimientos', corta: 'Movimientos', icono: ArrowLeftRight },
  { href: '/plan', etiqueta: 'Deudas y metas', corta: 'Plan', icono: Target },
  { href: '/listas', etiqueta: 'Listas de compras', corta: 'Listas', icono: ShoppingBasket },
  { href: '/ajustes', etiqueta: 'Ajustes', corta: 'Ajustes', icono: Settings },
];

/** Cuaderno de negocio: pedidos, productos, movimientos y carta (sin presupuesto, deudas ni listas). */
export const DESTINOS_NEGOCIO: Destino[] = [
  { href: '/', etiqueta: 'Pedidos', corta: 'Pedidos', icono: ClipboardList },
  { href: '/productos', etiqueta: 'Productos', corta: 'Productos', icono: Package },
  { href: '/movimientos', etiqueta: 'Movimientos', corta: 'Movimientos', icono: ArrowLeftRight },
  { href: '/carta', etiqueta: 'Carta por QR', corta: 'Carta', icono: QrCode },
  { href: '/ajustes', etiqueta: 'Ajustes', corta: 'Ajustes', icono: Settings },
];

/** Pantallas que solo existen en un tipo de cuaderno: si se entra por la dirección, se vuelve al inicio. */
export const SOLO_HOGAR = ['/presupuesto', '/plan', '/listas'];
export const SOLO_NEGOCIO = ['/productos', '/carta'];

const activo = (path: string, href: string) => (href === '/' ? path === '/' : path.startsWith(href));

export function EstadoConexion({ className }: { className?: string }) {
  const { conexion } = useFinanzas();
  const [txt, color] =
    conexion === 'sin-conexion' ? ['Sin conexión', 'bg-neg'] : conexion === 'guardando' ? ['Guardando…', 'bg-warn'] : ['Guardado', 'bg-pos'];
  return (
    <span className={cx('inline-flex items-center gap-1.5 text-[12px] text-muted', className)} role="status" aria-live="polite">
      <span className={cx('size-2 rounded-full', color)} />
      {txt}
    </span>
  );
}

export function BarraLateral() {
  const path = usePathname();
  const { estado, abrirRegistro, puedeEditar, refrescar, refrescando, esNegocio } = useFinanzas();
  const { abrirToma } = usePedidos();
  const CuadernoIcono = esNegocio ? Store : BookOpen;
  return (
    <aside className="sticky top-0 hidden h-dvh w-[248px] shrink-0 flex-col border-r border-line bg-bg px-4 py-6 lg:flex">
      <Link href="/" className="foco rounded-2xl px-2" aria-label="FinnApp · Inicio">
        <Logotipo />
      </Link>

      {/* Cuaderno actual: lleva a la pre-vista para cambiar de cuaderno */}
      <Link href="/cuadernos" className="foco mt-5 flex items-center gap-2.5 rounded-2xl bg-surface px-3 py-2.5 transition hover:bg-surface-2"
        aria-label={`Cuaderno: ${estado?.cuaderno?.nombre ?? '…'}. Cambiar de cuaderno`}>
        <CuadernoIcono className="size-[18px] shrink-0 text-ink" />
        <span className="min-w-0 flex-1">
          <span className="block text-[11px] text-muted">{esNegocio ? 'Negocio' : 'Cuaderno'}</span>
          <span className="block truncate text-[13px] font-semibold">{estado?.cuaderno?.nombre ?? estado?.config.hogar ?? '…'}</span>
        </span>
        <ChevronsUpDown className="size-4 shrink-0 text-muted" />
      </Link>

      {puedeEditar ? (
        <button
          type="button"
          onClick={() => (esNegocio ? abrirToma() : abrirRegistro())}
          className="foco mt-4 inline-flex h-12 items-center justify-center gap-2 rounded-full bg-ink text-[14px] font-bold text-on-ink transition hover:opacity-90 active:scale-[0.98]"
        >
          <Plus className="size-[18px]" strokeWidth={2.4} /> {esNegocio ? 'Nuevo pedido' : 'Registrar movimiento'}
        </button>
      ) : estado && (
        <p className="mt-4 flex items-center justify-center gap-2 rounded-2xl border border-line px-3 py-2.5 text-[12px] font-semibold text-ink-2">
          <Eye className="size-4" /> Solo lectura
        </p>
      )}

      <nav className="mt-6 flex flex-col gap-1" aria-label="Principal">
        {(esNegocio ? DESTINOS_NEGOCIO : DESTINOS).map(d => {
          const on = activo(path, d.href);
          return (
            <Link
              key={d.href}
              href={d.href}
              aria-current={on ? 'page' : undefined}
              className={cx(
                'foco flex h-11 items-center gap-3 rounded-full px-4 text-[14px] font-semibold transition',
                // Seleccionado: píldora neutra (negra en claro, blanca en oscuro), como en la barra flotante del celular
                on ? 'bg-ink text-on-ink' : 'text-ink-2 hover:bg-surface',
              )}
            >
              <d.icono className="size-[19px]" strokeWidth={on ? 2.2 : 1.8} />
              {d.etiqueta}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto flex items-center justify-between gap-2 px-2">
        <EstadoConexion />
        <button type="button" onClick={() => refrescar()} disabled={refrescando} title="Traer los cambios de las demás personas"
          className="foco inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold text-ink-2 transition hover:bg-surface hover:text-ink disabled:opacity-60">
          <RefreshCw className={cx('size-3.5', refrescando && 'animate-spin text-accent-strong')} /> {refrescando ? 'Actualizando…' : 'Actualizar'}
        </button>
      </div>
    </aside>
  );
}

// En el celular: Inicio, Movimientos, Presupuesto y Plan en una píldora flotante; al lado, el botón de registrar
const MOVIL = [DESTINOS[0], DESTINOS[2], DESTINOS[1], DESTINOS[3]];
// En un negocio: Pedidos, Productos, Movimientos y Carta; el botón + toma un pedido
const MOVIL_NEGOCIO = DESTINOS_NEGOCIO.slice(0, 4);

/** Barra flotante: píldora negra con el destino activo en una píldora blanca (ícono + nombre) y el botón + aparte
 *  (negro en claro, blanco en oscuro).
 *  Al cambiar de pestaña la píldora clara se encoge en la anterior y crece en la nueva (ancho y nombre con fundido),
 *  y se marca al tocar, sin esperar a que cargue la ruta. */
export function NavegacionInferior() {
  const path = usePathname();
  const { abrirRegistro, puedeEditar, estado, registro, esNegocio } = useFinanzas();
  const { abrirToma, toma } = usePedidos();
  const fijos = esNegocio ? MOVIL_NEGOCIO : MOVIL;
  // Vistas que no están en la barra (Ajustes, Listas…): mientras estás en ellas, su pastilla aparece al final
  const extra = fijos.some(d => activo(path, d.href)) ? undefined
    : (esNegocio ? DESTINOS_NEGOCIO : DESTINOS).find(d => d.href !== '/' && activo(path, d.href));
  const destinos = extra ? [...fijos, extra] : fijos;
  // Con la hoja de registrar (o la toma del pedido) abierta, el + gira y queda como ×
  const abierto = esNegocio ? toma.abierta : registro.abierto;
  // Destino tocado mientras la ruta carga: se ve activo de inmediato
  const [tocado, setTocado] = useState<string | null>(null);
  useEffect(() => { setTocado(null); }, [path]);
  const actual = tocado ?? destinos.find(d => activo(path, d.href))?.href;
  return (
    <nav
      aria-label="Principal"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-4 pb-[max(env(safe-area-inset-bottom),12px)] lg:hidden"
    >
      <div className="pointer-events-auto mx-auto flex max-w-[360px] items-center gap-2">
        <ul className="relative flex h-[52px] min-w-0 flex-1 items-center gap-0.5 rounded-full bg-[var(--fin-from)] p-1 shadow-fin">
          {destinos.map(d => {
            const on = d.href === actual;
            return (
              <li key={d.href} className={cx('flex min-w-11 basis-11 transition-[flex-grow] duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none', on ? 'grow' : 'grow-0')}>
                <Link
                  href={d.href}
                  onClick={() => { if (!activo(path, d.href)) { setTocado(d.href); document.documentElement.dataset.tono = tonoDeRuta(d.href); } }}
                  aria-current={on ? 'page' : undefined}
                  aria-label={d.etiqueta}
                  title={d.etiqueta}
                  className={cx(
                    'foco flex h-11 w-full min-w-0 items-center justify-center overflow-hidden rounded-full text-[12px] font-bold transition-[background-color,color,padding,transform] duration-300 ease-out active:scale-[0.95]',
                    on ? 'bg-white px-3 text-[#0a0a0b]' : 'text-fin-muted hover:text-fin-ink',
                  )}
                >
                  <d.icono className="size-[19px] shrink-0 transition-transform duration-300" strokeWidth={on ? 2.2 : 1.8} />
                  <span
                    aria-hidden={!on}
                    className={cx(
                      'truncate whitespace-nowrap transition-[max-width,opacity,margin] duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none',
                      on ? 'ml-1.5 max-w-[110px] opacity-100 delay-75' : 'ml-0 max-w-0 opacity-0',
                    )}
                  >
                    {d.corta}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        {!puedeEditar && estado ? (
          <span className="grid size-[52px] shrink-0 place-items-center rounded-full border border-line bg-surface text-muted shadow-card" title="Este cuaderno es de solo lectura para ti" role="img" aria-label="Solo lectura">
            <Eye className="size-5" strokeWidth={1.8} />
          </span>
        ) : (
          <button
            type="button"
            onClick={() => (esNegocio ? abrirToma() : abrirRegistro())}
            aria-label={esNegocio ? 'Nuevo pedido' : 'Registrar movimiento'}
            aria-expanded={abierto}
            className={cx('foco grid size-[52px] shrink-0 place-items-center rounded-full bg-ink text-on-ink shadow-fin transition duration-300 active:scale-95',
              abierto && 'scale-90')}
          >
            {/* Con la hoja abierta el + gira y queda como × */}
            <Plus className={cx('size-6 transition-transform duration-500 ease-[cubic-bezier(0.2,0.9,0.25,1.4)] motion-reduce:transition-none', abierto && 'rotate-[135deg]')} strokeWidth={2.4} />
          </button>
        )}
      </div>
    </nav>
  );
}
