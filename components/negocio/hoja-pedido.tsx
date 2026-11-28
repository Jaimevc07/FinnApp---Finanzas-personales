'use client';
// Ver un pedido como un tiquete: qué lleva, cuánto es, qué se ha pagado y qué falta. Desde aquí se cobra,
// se edita, se deshace un pago o se cancela. No es una factura.
import { Ban, Check, CircleAlert, Pencil, Undo2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { cop, fechaCorta } from '@/lib/formato';
import { cuando, quienFue } from '@/lib/miembros';
import { estadoPedido, pagadoPedido, porCobrar, subtotalPedido, totalPedido } from '@/lib/pedidos';
import { etiquetaMedio, type Pedido } from '@/lib/tipos';
import { useFinanzas } from '../proveedor';
import { barras, Troquel } from '../recibo';
import { BotonAcento, cx } from '../ui/botones';
import { Insignia } from '../ui/datos';
import { Hoja } from '../ui/hoja';
import { Marca } from '../ui/marca';
import { usePedidos } from './pedidos';

/** Insignia con el estado del pedido: lo que falta (ámbar), pagado (verde) o cancelado (gris). Siempre con palabra e ícono. */
export function InsigniaPedido({ p, corta }: { p: Pedido; corta?: boolean }) {
  const e = estadoPedido(p);
  if (e === 'cancelado') return <Insignia><Ban className="size-3" /> Cancelado</Insignia>;
  if (e === 'pagado') return <Insignia tono="pos"><Check className="size-3" strokeWidth={3} /> Pagado</Insignia>;
  const abonado = pagadoPedido(p) > 0;
  return <Insignia tono="warn"><CircleAlert className="size-3" /> {corta ? (abonado ? 'Falta' : 'Por cobrar') : abonado ? `Faltan ${cop(porCobrar(p))}` : 'Por cobrar'}</Insignia>;
}

export function HojaPedido() {
  const { estado, puedeEditar } = useFinanzas();
  const { viendo, cerrarPedido, abrirToma, abrirCobro, deshacerPago, cancelar } = usePedidos();
  const p = viendo.pedido;
  const [cancelando, setCancelando] = useState(false);
  const [motivo, setMotivo] = useState('');
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => { if (viendo.abierto) { setCancelando(false); setMotivo(''); setOcupado(false); } }, [viendo.abierto, p?.id]);

  const falta = p ? porCobrar(p) : 0;
  const activo = !!p && !p.cancelado;

  async function deshacer(pagoId: number, valor: number) {
    if (!p || !confirm(`¿Deshacer el pago de ${cop(valor)}? El pedido vuelve a quedar por cobrar y las ventas de ese día bajan.`)) return;
    setOcupado(true);
    await deshacerPago(p.id, pagoId).catch(() => {});
    setOcupado(false);
  }

  async function confirmarCancelacion(e: React.FormEvent) {
    e.preventDefault();
    if (!p || !motivo.trim()) return;
    setOcupado(true);
    await cancelar(p.id, motivo.trim()).then(() => setCancelando(false)).catch(() => {});
    setOcupado(false);
  }

  return (
    <Hoja abierta={viendo.abierto && !!p} onCerrar={cerrarPedido} titulo={p ? `Pedido #${p.numero}` : 'Pedido'} siempreActiva
      pie={
        <div className="flex items-center justify-end gap-1.5">
          <button type="button" onClick={cerrarPedido}
            className="foco mr-auto inline-flex h-11 items-center rounded-full px-4 text-[14px] font-semibold text-muted transition hover:bg-surface-2 hover:text-ink">
            Cerrar
          </button>
          {puedeEditar && activo && p && (
            <button type="button" onClick={() => { cerrarPedido(); abrirToma(p); }}
              className="foco inline-flex h-11 items-center gap-1.5 rounded-full bg-accent-soft px-4 text-[14px] font-semibold text-accent-strong transition hover:brightness-95 active:scale-[0.97]">
              <Pencil className="size-4" /> Editar
            </button>
          )}
          {puedeEditar && activo && falta > 0 && p && (
            <BotonAcento className="h-11! px-5! text-[14px]!" onClick={() => { cerrarPedido(); abrirCobro(p); }}>Cobrar {cop(falta)}</BotonAcento>
          )}
        </div>
      }>
      {p && estado && (() => {
        const total = totalPedido(p), subtotal = subtotalPedido(p), pagado = pagadoPedido(p);
        const numero = String(p.numero).padStart(6, '0');
        return (
          <div className="flex flex-col gap-4">
            <div className="rounded-3xl bg-surface-2 px-4 py-5">
              <div className="ticket-imprimir mx-auto max-w-[380px] drop-shadow-[0_10px_18px_rgb(0_0_0/0.14)]">
                <div className={cx('ticket bg-surface px-6 pt-7 pb-6', p.cancelado && 'opacity-70')}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-ink"><Marca className="size-5" claro /></span>
                      <div className="min-w-0">
                        <p className="truncate text-[13px] leading-tight font-bold">{estado.cuaderno?.nombre ?? estado.config.hogar}</p>
                        <p className="truncate text-[11px] text-muted">{[cuando(p.creado), quienFue(estado, p.creado_por)].filter(Boolean).join(' · ')}</p>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-[10px] font-bold tracking-[0.14em] text-muted uppercase">Pedido</p>
                      <p className="font-mono text-[12px] font-semibold tabular-nums">N.º {numero}</p>
                    </div>
                  </div>

                  <Troquel />

                  <div className="flex items-center justify-between gap-3">
                    <p className="min-w-0 text-[16px] leading-tight font-bold [overflow-wrap:anywhere]">{p.etiqueta || 'Sin mesa ni nombre'}</p>
                    <InsigniaPedido p={p} />
                  </div>
                  {p.telefono && <p className="mt-1 text-[12px] text-muted">Tel. {p.telefono}</p>}
                  {p.nota && <p className="mt-1 text-[12px] text-ink-2 [overflow-wrap:anywhere]">Nota: {p.nota}</p>}
                  {p.cancelado && <p className="mt-2 rounded-xl bg-surface-2 p-2.5 text-[12px] text-ink-2">Cancelado: {p.motivo_cancelacion || 'sin motivo'}</p>}

                  {/* Ítems */}
                  <ul className="mt-4 flex flex-col gap-2 text-[13px]">
                    {p.items.map(i => (
                      <li key={i.id} className="flex items-start gap-2">
                        <span className="w-7 shrink-0 font-semibold tabular-nums text-ink-2">{i.cantidad}×</span>
                        <span className="min-w-0 flex-1">
                          <span className="block font-medium [overflow-wrap:anywhere]">{i.nombre}</span>
                          {i.cantidad > 1 && <span className="block text-[11px] tabular-nums text-muted">{cop(i.precio)} c/u</span>}
                          {i.nota && <span className="block text-[11px] text-muted italic [overflow-wrap:anywhere]">{i.nota}</span>}
                        </span>
                        <span className="shrink-0 font-semibold tabular-nums">{cop(i.precio * i.cantidad)}</span>
                      </li>
                    ))}
                  </ul>

                  <Troquel />

                  <dl className="flex flex-col gap-1.5 text-[13px] tabular-nums">
                    {p.descuento > 0 && (
                      <>
                        <div className="flex justify-between gap-3"><dt className="text-muted">Subtotal</dt><dd className="font-semibold">{cop(subtotal)}</dd></div>
                        <div className="flex justify-between gap-3"><dt className="text-muted">Descuento</dt><dd className="font-semibold text-neg-text">−{cop(Math.min(p.descuento, subtotal))}</dd></div>
                      </>
                    )}
                    <div className="flex items-baseline justify-between gap-3">
                      <dt className="text-[14px] font-bold">Total</dt>
                      <dd className="text-[28px] leading-none font-extrabold tracking-[-0.03em]">{cop(total)}</dd>
                    </div>
                  </dl>

                  {(p.pagos.length > 0 || activo) && (
                    <>
                      <Troquel />
                      <dl className="flex flex-col gap-1.5 text-[13px] tabular-nums">
                        {p.pagos.map(g => (
                          <div key={g.id} className="flex justify-between gap-3">
                            <dt className="min-w-0 truncate text-muted">{etiquetaMedio(g.medio)} · {fechaCorta(g.fecha)}</dt>
                            <dd className="shrink-0 font-semibold text-pos-text">{cop(g.valor)}</dd>
                          </div>
                        ))}
                        {activo && (
                          <div className="flex justify-between gap-3 font-bold">
                            <dt>{falta > 0 ? 'Falta por cobrar' : 'Pagado'}</dt>
                            <dd className={falta > 0 ? 'text-warn-text' : 'text-pos-text'}>{falta > 0 ? cop(falta) : cop(pagado)}</dd>
                          </div>
                        )}
                      </dl>
                    </>
                  )}

                  <Troquel />

                  <div className="flex flex-col items-center gap-1.5" aria-hidden>
                    <div className="flex h-10 items-stretch gap-[2px]">
                      {barras(p.id).map((w, i) => <span key={i} className="bg-ink" style={{ width: w }} />)}
                    </div>
                    <p className="font-mono text-[10px] tracking-[0.3em] text-muted">{numero}·{p.dia.replaceAll('-', '')}</p>
                  </div>
                  <p className="mt-3 text-center text-[11px] font-semibold text-muted">No es una factura</p>
                </div>
              </div>
            </div>

            {/* Deshacer pagos y cancelar: fuera del tiquete, para quien puede editar */}
            {puedeEditar && activo && p.pagos.length > 0 && (
              <section aria-label="Pagos registrados">
                <h3 className="mb-1 px-1 text-[12px] font-semibold text-muted">Pagos registrados</h3>
                <ul className="flex flex-col">
                  {p.pagos.map(g => (
                    <li key={g.id} className="flex min-h-12 items-center gap-3 px-1">
                      <span className="min-w-0 flex-1 truncate text-[13px]">
                        <b className="font-semibold tabular-nums">{cop(g.valor)}</b> <span className="text-muted">· {etiquetaMedio(g.medio)} · {fechaCorta(g.fecha)}{quienFue(estado, g.creado_por) ? ` · ${quienFue(estado, g.creado_por)}` : ''}</span>
                      </span>
                      <button type="button" disabled={ocupado} onClick={() => deshacer(g.id, g.valor)}
                        className="foco inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold text-ink-2 transition hover:bg-surface-2 hover:text-ink disabled:opacity-40">
                        <Undo2 className="size-4" /> Deshacer
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {puedeEditar && activo && (cancelando ? (
              <form onSubmit={confirmarCancelacion} className="rounded-2xl bg-neg-soft p-4">
                <p className="text-[14px] font-semibold text-neg-text">Cancelar el pedido #{p.numero}</p>
                <p className="mt-0.5 text-[12px] text-ink-2">No se borra: queda marcado como cancelado y deja de contar.</p>
                <input value={motivo} onChange={e => setMotivo(e.target.value)} maxLength={160} autoFocus aria-label="Por qué se cancela" placeholder="Por qué se cancela (el cliente se fue, error…)"
                  className="foco mt-3 h-12 w-full rounded-2xl border border-transparent bg-surface px-4 text-[16px] text-ink placeholder:text-muted focus:border-accent lg:text-[14px]" />
                <div className="mt-3 flex justify-end gap-2">
                  <button type="button" onClick={() => setCancelando(false)} className="foco h-11 rounded-full px-4 text-[14px] font-semibold text-ink-2 transition hover:bg-surface/60">No cancelar</button>
                  <button type="submit" disabled={ocupado || !motivo.trim()} className="foco h-11 rounded-full bg-neg-text px-5 text-[14px] font-bold text-surface transition hover:opacity-90 disabled:opacity-40">Cancelar pedido</button>
                </div>
              </form>
            ) : p.pagos.length > 0 ? (
              <p className="px-1 text-[12px] text-muted">Para cancelar este pedido, primero deshaz sus pagos.</p>
            ) : (
              <button type="button" onClick={() => setCancelando(true)}
                className="foco inline-flex h-11 items-center gap-1.5 self-start rounded-full px-3 text-[13px] font-semibold text-neg-text transition hover:bg-neg-soft">
                <Ban className="size-4" /> Cancelar pedido
              </button>
            ))}
          </div>
        );
      })()}
    </Hoja>
  );
}
