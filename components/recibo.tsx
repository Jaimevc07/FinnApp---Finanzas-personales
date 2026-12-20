'use client';
// Recibo de un movimiento, como un tiquete impreso: al tocar un movimiento se ve esto primero,
// y desde aquí se pasa a editarlo (la hoja de registrar de siempre).
import { ArrowDownLeft, ArrowUpRight, Banknote, ClipboardList, CreditCard, Landmark, Pencil, type LucideIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { colorCategoria } from '@/lib/colores';
import { conSigno, fechaLarga } from '@/lib/formato';
import { iconoDe } from '@/lib/iconos';
import { comercioDeMovimiento } from '@/lib/comercios';
import { LogoComercio } from './ui/logo-comercio';
import { etiquetaMes } from '@/lib/meses';
import { cuando, quienFue } from '@/lib/miembros';
import { etiquetaMedio } from '@/lib/tipos';
import { usePedidos } from './negocio/pedidos';
import { useFinanzas } from './proveedor';
import { cx } from './ui/botones';
import { Hoja } from './ui/hoja';
import { Marca } from './ui/marca';

const ICONO_MEDIO: Record<string, LucideIcon> = { 'Efectivo': Banknote, 'Tarjeta de crédito': CreditCard };

/** Barras del código: anchos de 1 a 3 px sacados del número del movimiento (siempre las mismas para el mismo recibo). */
export function barras(id: number) {
  let x = (id * 2654435761) >>> 0;
  return Array.from({ length: 44 }, () => {
    x = (x * 1103515245 + 12345) >>> 0;
    return 1 + ((x >>> 16) % 3);
  });
}

function Fila({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-1.5 text-[13px]">
      <dt className="shrink-0 text-muted">{etiqueta}</dt>
      <dd className="min-w-0 text-right font-semibold text-ink">{children}</dd>
    </div>
  );
}

/** Separador punteado con dos muescas a los lados, como el troquel de un tiquete. */
export function Troquel() {
  return (
    <div className="relative my-4" aria-hidden>
      <span className="absolute top-1/2 -left-7 size-6 -translate-y-1/2 rounded-full bg-surface-2" />
      <span className="absolute top-1/2 -right-7 size-6 -translate-y-1/2 rounded-full bg-surface-2" />
      <div className="border-t-2 border-dashed border-line" />
    </div>
  );
}

export function HojaRecibo() {
  const { estado, recibo, cerrarRecibo, abrirRegistro, puedeEditar, esNegocio } = useFinanzas();
  const { pedirDia } = usePedidos();
  const router = useRouter();
  const m = estado?.movimientos.find(x => x.id === recibo.id);
  // Negocio: el ingreso "Ventas del día" suma los pagos de ese día con ese medio. No se edita a mano.
  const ventas = !!m?.ventas_dia;
  const [pagos, setPagos] = useState<number | null>(null);
  const fechaVentas = ventas && recibo.abierto ? m.fecha : null;
  const medioVentas = ventas ? m.medio : null;
  useEffect(() => {
    setPagos(null);
    if (!fechaVentas) return;
    let vigente = true;
    pedirDia(fechaVentas)
      .then(r => { if (vigente) setPagos(r.pedidos.reduce((n, p) => n + p.pagos.filter(g => g.fecha === fechaVentas && g.medio === medioVentas).length, 0)); })
      .catch(() => {});
    return () => { vigente = false; };
  }, [fechaVentas, medioVentas, pedirDia]);

  const verPedidos = () => {
    if (!m) return;
    cerrarRecibo();
    router.push(`/?dia=${m.fecha}`);
  };

  const editar = () => {
    if (!m) return;
    cerrarRecibo();
    abrirRegistro(m);
  };

  return (
    <Hoja abierta={recibo.abierto && !!m} onCerrar={cerrarRecibo} titulo="Recibo" siempreActiva
      pie={
        // Sutil: botones bajos a la derecha; cerrar es solo texto y editar, una pastilla suave
        <div className="flex items-center justify-end gap-1.5">
          <button type="button" onClick={cerrarRecibo}
            className="foco inline-flex h-11 items-center rounded-full px-4 text-[14px] font-semibold text-muted transition hover:bg-surface-2 hover:text-ink">
            Cerrar
          </button>
          {ventas && (
            <button type="button" onClick={verPedidos}
              className="foco inline-flex h-11 items-center gap-1.5 rounded-full bg-accent-soft px-4 text-[14px] font-semibold text-accent-strong transition hover:brightness-95 active:scale-[0.97]">
              <ClipboardList className="size-4" /> Ver pedidos de ese día
            </button>
          )}
          {puedeEditar && !ventas && (
            <button type="button" onClick={editar}
              className="foco inline-flex h-11 items-center gap-1.5 rounded-full bg-accent-soft px-4 text-[14px] font-semibold text-accent-strong transition hover:brightness-95 active:scale-[0.97]">
              <Pencil className="size-4" /> Editar
            </button>
          )}
        </div>
      }>
      {m && estado && (() => {
        const ingreso = m.tipo === 'ingreso';
        const rubro = estado.rubros.find(r => r.id === m.rubro_id)?.nombre;
        const tarjeta = estado.rubros.find(r => r.id === m.tarjeta_id)?.nombre;
        const IconoCat = iconoDe(m.categoria, estado.categorias);
        const comercio = comercioDeMovimiento(m);
        const IconoMedio = tarjeta ? CreditCard : ICONO_MEDIO[m.medio] ?? Landmark;
        const quien = quienFue(estado, m.creado_por);
        const editor = quienFue(estado, m.editado_por);
        const anio = m.fecha.slice(0, 4);
        return (
          // Bandeja gris y, encima, el tiquete blanco que "sale impreso"
          <div className="rounded-3xl bg-surface-2 px-4 py-5">
            <div className="ticket-imprimir mx-auto max-w-[380px] drop-shadow-[0_10px_18px_rgb(0_0_0/0.14)]">
              <div className="ticket bg-surface px-6 pt-7 pb-6">
                {/* Encabezado */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-ink"><Marca className="size-5" claro /></span>
                    <div className="min-w-0">
                      <p className="text-[13px] leading-tight font-bold">Finanzas Hogar</p>
                      <p className="truncate text-[11px] text-muted">{estado.cuaderno?.nombre ?? estado.config.hogar}</p>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-[10px] font-bold tracking-[0.14em] text-muted uppercase">Recibo</p>
                    <p className="font-mono text-[12px] font-semibold tabular-nums">N.º {String(m.id).padStart(6, '0')}</p>
                  </div>
                </div>

                <Troquel />

                {/* Monto protagonista */}
                <div className="text-center">
                  <span className={cx('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold',
                    ingreso ? 'bg-pos-soft text-pos-text' : 'bg-neg-soft text-neg-text')}>
                    {ingreso ? <ArrowDownLeft className="size-3.5" /> : <ArrowUpRight className="size-3.5" />} {ingreso ? 'Ingreso' : 'Egreso'}
                  </span>
                  {comercio && <LogoComercio comercio={comercio} tamano="lg" className="mx-auto mt-3" />}
                  <p className="mt-2 text-[15px] font-semibold text-ink-2">{m.descripcion || m.categoria}</p>
                  <p className={cx('mt-1 text-[36px] leading-none font-extrabold tracking-[-0.03em]', ingreso ? 'text-pos-text' : 'text-neg-text')}>
                    {conSigno(m.valor, m.tipo)}
                  </p>
                </div>

                <Troquel />

                {/* Detalle */}
                <dl>
                  <Fila etiqueta="Fecha">{fechaLarga(m.fecha)} {anio}</Fila>
                  <Fila etiqueta="Cuenta en">Presupuesto de {etiquetaMes(m.mes)}</Fila>
                  <Fila etiqueta="Categoría">
                    <span className="inline-flex items-center gap-1.5">
                      <span data-cat={colorCategoria(m.categoria, estado.categorias)} className="grid size-5 shrink-0 place-items-center rounded-md"><IconoCat className="size-3" /></span>
                      {m.categoria}
                    </span>
                  </Fila>
                  {rubro && <Fila etiqueta="Ítem">{rubro}</Fila>}
                  <Fila etiqueta="Medio de pago">
                    <span className="inline-flex items-center gap-1.5"><IconoMedio className="size-3.5 shrink-0 text-muted" /> {tarjeta ?? (esNegocio ? etiquetaMedio(m.medio) : m.medio)}</span>
                  </Fila>
                  {ventas && <Fila etiqueta="Suma">{pagos === null ? 'Los pagos de ese día' : `${pagos} ${pagos === 1 ? 'pago' : 'pagos'} de pedidos`}</Fila>}
                  {(quien || m.creado) && <Fila etiqueta="Registró">{[quien, cuando(m.creado)].filter(Boolean).join(' · ')}</Fila>}
                  {m.editado && <Fila etiqueta="Editado">{[editor, cuando(m.editado)].filter(Boolean).join(' · ')}</Fila>}
                </dl>

                <Troquel />

                {/* Código de barras decorativo */}
                <div className="flex flex-col items-center gap-1.5" aria-hidden>
                  <div className="flex h-11 items-stretch gap-[2px]">
                    {barras(m.id).map((w, i) => <span key={i} className="bg-ink" style={{ width: w }} />)}
                  </div>
                  <p className="font-mono text-[10px] tracking-[0.3em] text-muted">{String(m.id).padStart(6, '0')}·{m.mes.replace('-', '')}</p>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </Hoja>
  );
}
