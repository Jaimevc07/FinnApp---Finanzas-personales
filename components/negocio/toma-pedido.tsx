'use client';
// Tomar un pedido a pantalla completa: se tocan los productos (cada toque suma uno), se ve el total y se
// guarda sin cobrar o se pasa a cobrar. En el celular el pedido va en una barra fija abajo que se despliega;
// en el computador, productos a la izquierda y el pedido a la derecha. También edita un pedido que ya existe.
import { ChevronUp, MessageSquareText, Minus, Plus, Search, StickyNote, Trash2, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { colorCategoria } from '@/lib/colores';
import { cop } from '@/lib/formato';
import { resolverIcono } from '@/lib/iconos';
import { pagadoPedido } from '@/lib/pedidos';
import type { DatosPedido, Producto } from '@/lib/tipos';
import { useFinanzas } from '../proveedor';
import { cx } from '../ui/botones';
import { EntradaDinero } from '../ui/campos';
import { usePedidos } from './pedidos';

type Linea = {
  clave: string;
  /** Ítem que ya existía en el pedido (conserva el precio con que se vendió) */
  id?: number;
  producto_id: number | null;
  nombre: string;
  precio: number;
  cantidad: number;
  nota: string;
};

const sinTildes = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
let consecutivo = 0;
const claveNueva = () => `n${++consecutivo}`;

export function TomaPedido() {
  const { estado, avisar } = useFinanzas();
  const { toma, cerrarToma, crear, editar, abrirCobro } = usePedidos();
  const ref = useRef<HTMLDialogElement>(null);
  const pedido = toma.pedido;

  const [etiqueta, setEtiqueta] = useState('');
  const [telefono, setTelefono] = useState('');
  const [nota, setNota] = useState('');
  const [descuento, setDescuento] = useState(0);
  const [lineas, setLineas] = useState<Linea[]>([]);
  const [busca, setBusca] = useState('');
  const [libre, setLibre] = useState(false);
  const [libreNombre, setLibreNombre] = useState('');
  const [libreValor, setLibreValor] = useState(0);
  const [desplegado, setDesplegado] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [tocado, setTocado] = useState(false);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (toma.abierta && !d.open) {
      setEtiqueta(pedido?.etiqueta ?? '');
      setTelefono(pedido?.telefono ?? '');
      setNota(pedido?.nota ?? '');
      setDescuento(pedido?.descuento ?? 0);
      setLineas(pedido ? pedido.items.map(i => ({ clave: `e${i.id}`, id: i.id, producto_id: i.producto_id, nombre: i.nombre, precio: i.precio, cantidad: i.cantidad, nota: i.nota })) : []);
      setBusca(''); setLibre(false); setLibreNombre(''); setLibreValor(0); setDesplegado(false); setGuardando(false); setTocado(false);
      d.showModal();
    }
    if (!toma.abierta && d.open) d.close();
  }, [toma.abierta, pedido]);

  const productos = useMemo(() => (estado?.productos ?? []).filter(p => !p.archivado && p.activo), [estado?.productos]);
  const grupos = useMemo(() => {
    const q = sinTildes(busca.trim());
    const mapa = new Map<string, Producto[]>();
    for (const p of productos) {
      if (q && !sinTildes(p.nombre).includes(q)) continue;
      const g = p.grupo || 'Otros';
      mapa.set(g, [...(mapa.get(g) ?? []), p]);
    }
    return [...mapa.entries()];
  }, [productos, busca]);
  const nombresGrupo = useMemo(() => [...new Set(productos.map(p => p.grupo || 'Otros'))].map(nombre => ({ nombre })), [productos]);

  const unidades = lineas.reduce((s, l) => s + l.cantidad, 0);
  const subtotal = lineas.reduce((s, l) => s + l.precio * l.cantidad, 0);
  const total = Math.max(0, subtotal - descuento);
  const pagado = pedido ? pagadoPedido(pedido) : 0;
  const cantidadDe = (productoId: number) => lineas.reduce((s, l) => s + (l.producto_id === productoId ? l.cantidad : 0), 0);

  const cambiar = (fn: (l: Linea[]) => Linea[]) => { setTocado(true); setLineas(fn); };
  const sumar = (p: Producto) => cambiar(ls => {
    // Suma a la línea de ese producto si ya está (la última, por si hay una vieja y una nueva)
    const i = ls.findLastIndex(l => l.producto_id === p.id);
    if (i >= 0) return ls.map((l, j) => (j === i ? { ...l, cantidad: Math.min(999, l.cantidad + 1) } : l));
    return [...ls, { clave: claveNueva(), producto_id: p.id, nombre: p.nombre, precio: p.precio, cantidad: 1, nota: '' }];
  });
  const restar = (productoId: number) => cambiar(ls => {
    const i = ls.findLastIndex(l => l.producto_id === productoId);
    if (i < 0) return ls;
    return ls[i].cantidad > 1 ? ls.map((l, j) => (j === i ? { ...l, cantidad: l.cantidad - 1 } : l)) : ls.filter((_, j) => j !== i);
  });
  const ajustar = (clave: string, delta: number) => cambiar(ls => ls.flatMap(l => {
    if (l.clave !== clave) return [l];
    const n = l.cantidad + delta;
    return n < 1 ? [] : [{ ...l, cantidad: Math.min(999, n) }];
  }));
  const anotar = (clave: string, texto: string) => cambiar(ls => ls.map(l => (l.clave === clave ? { ...l, nota: texto } : l)));
  const agregarLibre = () => {
    if (libreValor <= 0) return avisar('Escribe el valor');
    cambiar(ls => [...ls, { clave: claveNueva(), producto_id: null, nombre: libreNombre.trim() || 'Otro', precio: libreValor, cantidad: 1, nota: '' }]);
    setLibreNombre(''); setLibreValor(0); setLibre(false);
  };

  const cerrar = () => {
    if (guardando) return;
    if (tocado && lineas.length > 0 && !confirm(pedido ? '¿Salir sin guardar los cambios del pedido?' : '¿Salir sin guardar el pedido?')) return;
    cerrarToma();
  };

  async function guardar(cobrar: boolean) {
    if (!lineas.length) return avisar('Agrega al menos un producto');
    if (pedido && total < pagado) return avisar(`El pedido ya tiene ${cop(pagado)} pagados: no puede quedar por menos`);
    setGuardando(true);
    const datos: DatosPedido = {
      etiqueta: etiqueta.trim(), telefono: telefono.trim(), nota: nota.trim(), descuento,
      items: lineas.map(l => ({ id: l.id, producto_id: l.producto_id, nombre: l.nombre, precio: l.precio, cantidad: l.cantidad, nota: l.nota.trim() })),
    };
    try {
      const p = pedido ? await editar(pedido.id, datos) : await crear(datos);
      cerrarToma();
      if (cobrar && total - pagado > 0) abrirCobro(p);
      else avisar(pedido ? `Pedido #${p.numero} actualizado` : `Pedido #${p.numero} guardado sin cobrar`);
    } catch { /* el aviso con el motivo ya salió */ } finally {
      setGuardando(false);
    }
  }

  const falta = Math.max(0, total - pagado);
  const botones = (
    <div className="grid grid-cols-2 gap-2.5">
      <button type="button" disabled={guardando || !lineas.length} onClick={() => guardar(false)}
        className="foco inline-flex h-[52px] min-w-0 items-center justify-center rounded-full border border-line bg-surface px-3 text-[15px] font-semibold text-ink transition hover:bg-surface-2 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-40">
        <span className="truncate">{pedido ? 'Guardar' : 'Guardar sin cobrar'}</span>
      </button>
      <button type="button" disabled={guardando || !lineas.length || falta <= 0} onClick={() => guardar(true)}
        className="foco inline-flex h-[52px] min-w-0 items-center justify-center rounded-full bg-accent-fill px-3 text-[15px] font-bold text-accent-ink transition hover:bg-accent-fill-hover active:scale-[0.98] disabled:pointer-events-none disabled:opacity-40">
        <span className="truncate">{guardando ? 'Guardando…' : 'Cobrar'}</span>
      </button>
    </div>
  );

  const panel = (
    <PanelPedido lineas={lineas} ajustar={ajustar} anotar={anotar} subtotal={subtotal} total={total} pagado={pagado}
      descuento={descuento} setDescuento={v => { setTocado(true); setDescuento(v); }}
      nota={nota} setNota={v => { setTocado(true); setNota(v); }} telefono={telefono} setTelefono={v => { setTocado(true); setTelefono(v); }} />
  );

  return (
    <dialog ref={ref} className="asistente" aria-label={pedido ? `Editar pedido ${pedido.numero}` : 'Nuevo pedido'}
      onCancel={e => { e.preventDefault(); cerrar(); }} onClose={() => { if (toma.abierta) cerrarToma(); }}>
      {toma.abierta && (
        <div className="mx-auto flex min-h-dvh w-full max-w-[1200px] flex-col px-4 lg:px-8">
          {/* Arriba, siempre a la vista: cerrar, qué pedido es y para quién */}
          <header className="sticky top-0 z-20 -mx-4 flex items-center gap-3 bg-bg/90 px-4 pt-[max(env(safe-area-inset-top),14px)] pb-3 backdrop-blur-xl lg:-mx-8 lg:px-8">
            <button type="button" onClick={cerrar} aria-label="Cerrar"
              className="foco grid size-11 shrink-0 place-items-center rounded-full border border-line bg-surface text-ink transition hover:bg-surface-2 active:scale-[0.96]">
              <X className="size-[18px]" />
            </button>
            <div className="min-w-0 shrink-0">
              <p className="text-[11px] font-semibold text-muted">{pedido ? 'Editar' : 'Nuevo'}</p>
              <h2 className="text-[18px] leading-tight font-bold tracking-tight">{pedido ? `Pedido #${pedido.numero}` : 'Pedido'}</h2>
            </div>
            <input value={etiqueta} onChange={e => { setTocado(true); setEtiqueta(e.target.value); }} maxLength={60} aria-label="Mesa o nombre del cliente"
              placeholder="Mesa o nombre (opcional)"
              className="foco h-11 min-w-0 flex-1 rounded-full border border-transparent bg-surface px-4 text-[16px] font-semibold text-ink shadow-card placeholder:font-medium placeholder:text-muted focus:border-accent lg:max-w-[360px] lg:text-[15px]" />
          </header>

          <div className="grid flex-1 grid-cols-1 gap-6 pt-2 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start">
            {/* Productos: tocar suma uno */}
            <section className="min-w-0 pb-[190px] lg:pb-10" aria-label="Productos">
              {productos.length > 6 && (
                <label className="relative mb-4 block">
                  <Search className="pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-muted" aria-hidden />
                  <input value={busca} onChange={e => setBusca(e.target.value)} type="search" aria-label="Buscar producto" placeholder="Buscar producto"
                    className="foco h-12 w-full rounded-full border border-transparent bg-surface pr-4 pl-11 text-[16px] text-ink shadow-card placeholder:text-muted focus:border-accent lg:text-[15px]" />
                </label>
              )}

              {productos.length === 0 && (
                <p className="rounded-3xl bg-surface p-5 text-[14px] text-ink-2 shadow-card">
                  Aún no hay productos disponibles. Créalos en <b className="font-semibold text-ink">Productos</b> o agrega el pedido con <b className="font-semibold text-ink">Otro valor</b>.
                </p>
              )}
              {productos.length > 0 && grupos.length === 0 && <p className="px-1 py-6 text-center text-[14px] text-muted">Ningún producto se llama así.</p>}

              {grupos.map(([grupo, lista]) => (
                <div key={grupo} className="mb-5">
                  <h3 className="mb-2 px-1 text-[12px] font-bold tracking-[0.08em] text-muted uppercase">{grupo}</h3>
                  <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-4">
                    {lista.map(p => {
                      const n = cantidadDe(p.id);
                      const Icono = resolverIcono(p.icono, p.nombre, 'utensils');
                      return (
                        <li key={p.id} className="relative">
                          <button type="button" onClick={() => sumar(p)} aria-label={`Agregar ${p.nombre}, ${cop(p.precio)}${n ? `. Lleva ${n}` : ''}`}
                            className={cx('foco flex min-h-[108px] w-full flex-col items-start rounded-3xl p-3 text-left transition duration-150 active:scale-[0.97]',
                              n ? 'bg-accent-soft ring-2 ring-accent' : 'bg-surface shadow-card hover:-translate-y-0.5')}>
                            <span data-cat={colorCategoria(grupo, nombresGrupo)} className="grid size-9 shrink-0 place-items-center rounded-xl"><Icono className="size-[18px]" strokeWidth={1.9} /></span>
                            <span className="mt-2 line-clamp-2 text-[14px] leading-tight font-semibold text-ink">{p.nombre}</span>
                            <span className="mt-auto pt-1 text-[13px] font-bold tabular-nums text-ink-2">{cop(p.precio)}</span>
                          </button>
                          {n > 0 && (
                            <span className="absolute top-2 right-2 flex items-center gap-1">
                              <button type="button" onClick={() => restar(p.id)} aria-label={`Quitar uno de ${p.nombre}`}
                                className="foco relative grid size-9 place-items-center rounded-full bg-surface text-ink shadow-card transition after:absolute after:-inset-1 active:scale-[0.92]">
                                <Minus className="size-4" strokeWidth={2.6} />
                              </button>
                              <span className="grid h-9 min-w-9 place-items-center rounded-full bg-accent-fill px-2 text-[14px] font-bold tabular-nums text-accent-ink" aria-hidden>{n}</span>
                            </span>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}

              {/* Ítem de valor libre: algo que no está en la lista */}
              {libre ? (
                <form onSubmit={e => { e.preventDefault(); agregarLibre(); }} className="rounded-3xl bg-surface p-4 shadow-card">
                  <p className="text-[14px] font-semibold">Otro valor</p>
                  <p className="mt-0.5 text-[12px] text-muted">Para cobrar algo que no está en tus productos.</p>
                  <div className="mt-3 grid gap-2.5 sm:grid-cols-[minmax(0,1fr)_170px]">
                    <input value={libreNombre} onChange={e => setLibreNombre(e.target.value)} maxLength={80} autoFocus aria-label="Qué es" placeholder="Qué es (ej: Domicilio)"
                      className="foco h-[52px] min-w-0 rounded-[18px] border border-transparent bg-surface-2 px-4 text-[16px] text-ink placeholder:text-muted focus:border-accent focus:bg-surface lg:text-[15px]" />
                    <EntradaDinero valor={libreValor} onValor={setLibreValor} aria-label="Valor" placeholder="0" />
                  </div>
                  <div className="mt-3 flex justify-end gap-2">
                    <button type="button" onClick={() => setLibre(false)} className="foco h-11 rounded-full px-4 text-[14px] font-semibold text-muted transition hover:bg-surface-2 hover:text-ink">Cancelar</button>
                    <button type="submit" className="foco h-11 rounded-full bg-ink px-5 text-[14px] font-semibold text-on-ink transition hover:opacity-90 active:scale-[0.97]">Agregar</button>
                  </div>
                </form>
              ) : (
                <button type="button" onClick={() => setLibre(true)}
                  className="foco flex h-14 w-full items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-line text-[14px] font-semibold text-ink-2 transition hover:border-accent hover:text-ink">
                  <Plus className="size-[18px]" strokeWidth={2.2} /> Otro valor
                </button>
              )}
            </section>

            {/* Computador: el pedido siempre a la vista, a la derecha */}
            <aside className="sticky top-[84px] hidden max-h-[calc(100dvh-108px)] flex-col rounded-3xl bg-surface shadow-card lg:flex" aria-label="El pedido">
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5">{panel}</div>
              <div className="border-t border-line p-5">
                <Total unidades={unidades} total={total} falta={falta} pagado={pagado} />
                <div className="mt-4">{botones}</div>
              </div>
            </aside>
          </div>

          {/* Celular: barra fija con el total; se despliega para ver y ajustar el pedido */}
          <div className="fixed inset-x-0 bottom-0 z-30 lg:hidden">
            {desplegado && <button type="button" aria-label="Ocultar el pedido" onClick={() => setDesplegado(false)} className="fixed inset-0 -z-10 bg-black/40" />}
            <div className="rounded-t-3xl bg-surface shadow-[0_-10px_30px_rgb(0_0_0/0.14)]">
              {desplegado && <div className="max-h-[58dvh] overflow-y-auto overscroll-contain px-4 pt-4">{panel}</div>}
              <div className="px-4 pt-3 pb-[max(env(safe-area-inset-bottom),14px)]">
                <button type="button" onClick={() => setDesplegado(v => !v)} aria-expanded={desplegado} disabled={!lineas.length}
                  className="foco flex w-full items-center gap-3 rounded-2xl text-left disabled:opacity-100">
                  <span className="min-w-0 flex-1"><Total unidades={unidades} total={total} falta={falta} pagado={pagado} /></span>
                  {lineas.length > 0 && (
                    <span className="inline-flex h-9 shrink-0 items-center gap-1 rounded-full bg-surface-2 px-3 text-[12px] font-semibold text-ink-2">
                      {desplegado ? 'Ocultar' : 'Ver pedido'} <ChevronUp className={cx('size-4 transition-transform', desplegado && 'rotate-180')} />
                    </span>
                  )}
                </button>
                <div className="mt-3">{botones}</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}

function Total({ unidades, total, falta, pagado }: { unidades: number; total: number; falta: number; pagado: number }) {
  return (
    <span className="flex items-end justify-between gap-3">
      <span className="min-w-0">
        <span className="block text-[12px] font-medium text-muted">{unidades === 0 ? 'Toca los productos' : `${unidades} ${unidades === 1 ? 'ítem' : 'ítems'}`}</span>
        {pagado > 0 && <span className="block text-[12px] text-muted">Ya pagó {cop(pagado)} · falta <b className="font-semibold text-ink-2">{cop(falta)}</b></span>}
      </span>
      <span className="shrink-0 text-[26px] leading-none font-extrabold tracking-[-0.03em] tabular-nums">{cop(total)}</span>
    </span>
  );
}

/** El pedido: cada ítem con su cantidad y su nota, el descuento y los datos opcionales. */
function PanelPedido({ lineas, ajustar, anotar, subtotal, total, pagado, descuento, setDescuento, nota, setNota, telefono, setTelefono }: {
  lineas: Linea[]; ajustar: (clave: string, delta: number) => void; anotar: (clave: string, texto: string) => void;
  subtotal: number; total: number; pagado: number; descuento: number; setDescuento: (v: number) => void;
  nota: string; setNota: (v: string) => void; telefono: string; setTelefono: (v: string) => void;
}) {
  const [conNota, setConNota] = useState<string | null>(null);
  const claseCampo = 'foco h-12 w-full min-w-0 rounded-2xl border border-transparent bg-surface-2 px-4 text-[16px] text-ink placeholder:text-muted focus:border-accent focus:bg-surface lg:text-[14px]';

  if (!lineas.length) {
    return (
      <div className="flex flex-col items-center px-4 py-10 text-center">
        <span className="mb-3 grid size-12 place-items-center rounded-2xl bg-surface-2 text-muted"><StickyNote className="size-[22px]" strokeWidth={1.8} /></span>
        <p className="text-[14px] font-semibold">El pedido está vacío</p>
        <p className="mt-1 max-w-[240px] text-[13px] text-muted">Toca un producto para agregarlo. Cada toque suma uno.</p>
      </div>
    );
  }

  return (
    <div>
      <ul className="flex flex-col divide-y divide-line">
        {lineas.map(l => {
          const abierta = conNota === l.clave || !!l.nota;
          return (
            <li key={l.clave} className="py-3 first:pt-0">
              <div className="flex items-center gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] leading-tight font-semibold [overflow-wrap:anywhere]">{l.nombre}</p>
                  <p className="mt-0.5 text-[12px] tabular-nums text-muted">{cop(l.precio)} c/u · <b className="font-semibold text-ink-2">{cop(l.precio * l.cantidad)}</b></p>
                </div>
                {!abierta && (
                  <button type="button" onClick={() => setConNota(l.clave)} aria-label={`Agregar una nota a ${l.nombre}`} title="Nota (sin cebolla, para llevar…)"
                    className="foco grid size-11 shrink-0 place-items-center rounded-full text-muted transition hover:bg-surface-2 hover:text-ink">
                    <MessageSquareText className="size-[18px]" />
                  </button>
                )}
                <div className="flex shrink-0 items-center rounded-full bg-surface-2">
                  <button type="button" onClick={() => ajustar(l.clave, -1)} aria-label={l.cantidad === 1 ? `Quitar ${l.nombre}` : `Quitar uno de ${l.nombre}`}
                    className="foco grid size-11 place-items-center rounded-full text-ink transition hover:bg-surface-3 active:scale-[0.92]">
                    {l.cantidad === 1 ? <Trash2 className="size-4 text-neg-text" /> : <Minus className="size-4" strokeWidth={2.6} />}
                  </button>
                  <span className="min-w-6 text-center text-[15px] font-bold tabular-nums" aria-label={`Cantidad: ${l.cantidad}`}>{l.cantidad}</span>
                  <button type="button" onClick={() => ajustar(l.clave, 1)} aria-label={`Agregar uno de ${l.nombre}`}
                    className="foco grid size-11 place-items-center rounded-full text-ink transition hover:bg-surface-3 active:scale-[0.92]">
                    <Plus className="size-4" strokeWidth={2.6} />
                  </button>
                </div>
              </div>
              {abierta && (
                <input value={l.nota} onChange={e => anotar(l.clave, e.target.value)} maxLength={120} autoFocus={conNota === l.clave && !l.nota}
                  aria-label={`Nota de ${l.nombre}`} placeholder="Nota: sin cebolla, para llevar…"
                  className={cx(claseCampo, 'mt-2 h-11 text-[14px]')} />
              )}
            </li>
          );
        })}
      </ul>

      <div className="mt-4 grid grid-cols-2 gap-2.5">
        <label className="col-span-2 flex flex-col gap-1.5 sm:col-span-1">
          <span className="pl-1 text-[12px] font-semibold text-muted">Descuento</span>
          <EntradaDinero valor={descuento} onValor={setDescuento} limpiable aria-label="Descuento en pesos" placeholder="0" />
        </label>
        <label className="col-span-2 flex flex-col gap-1.5 sm:col-span-1">
          <span className="pl-1 text-[12px] font-semibold text-muted">Teléfono (opcional)</span>
          <input value={telefono} onChange={e => setTelefono(e.target.value)} maxLength={30} type="tel" inputMode="tel" autoComplete="off" placeholder="Para domicilios" className={cx(claseCampo, 'h-[52px]')} />
        </label>
        <label className="col-span-2 flex flex-col gap-1.5">
          <span className="pl-1 text-[12px] font-semibold text-muted">Nota del pedido (opcional)</span>
          <input value={nota} onChange={e => setNota(e.target.value)} maxLength={200} placeholder="Para llevar, dirección, hora de entrega…" className={claseCampo} />
        </label>
      </div>

      {(descuento > 0 || pagado > 0) && (
        <dl className="mt-4 flex flex-col gap-1 rounded-2xl bg-surface-2 p-3 text-[13px] tabular-nums">
          <div className="flex justify-between gap-3"><dt className="text-muted">Subtotal</dt><dd className="font-semibold">{cop(subtotal)}</dd></div>
          {descuento > 0 && <div className="flex justify-between gap-3"><dt className="text-muted">Descuento</dt><dd className="font-semibold text-neg-text">−{cop(Math.min(descuento, subtotal))}</dd></div>}
          <div className="flex justify-between gap-3"><dt className="text-muted">Total</dt><dd className="font-bold">{cop(total)}</dd></div>
          {pagado > 0 && <div className="flex justify-between gap-3"><dt className="text-muted">Ya pagado</dt><dd className="font-semibold text-pos-text">{cop(pagado)}</dd></div>}
        </dl>
      )}
    </div>
  );
}
