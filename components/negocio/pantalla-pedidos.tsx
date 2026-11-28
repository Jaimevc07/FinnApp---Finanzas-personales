'use client';
// Inicio de un cuaderno de negocio: cuánto se ha vendido hoy, qué pedidos faltan por cobrar y los de hoy.
// Los pedidos se consultan cada 5 s mientras esta pantalla está a la vista (ver ProveedorPedidos).
import { ArrowLeft, ClipboardList, Package, Plus, Settings, Store } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { BotonTema } from '@/components/boton-tema';
import { EstadoConexion } from '@/components/navegacion';
import { useDatos } from '@/components/proveedor';
import { BotonCircular, BotonPrimario, cx } from '@/components/ui/botones';
import { EncabezadoPantalla, Esqueleto, Tarjeta, Vacio } from '@/components/ui/estructura';
import { AccionesHeroe, BarraDato, BotonHeroe, ChipDato, CifraHeroe, EtiquetaHeroe, FilaChips, TarjetaDato, partirMonto } from '@/components/ui/heroe';
import { Segmentado } from '@/components/ui/segmentado';
import { cop, copCorto, fechaLarga, numero } from '@/lib/formato';
import { cuando, iniciales, miembroDe, primerNombre } from '@/lib/miembros';
import { estadoPedido, porCobrar, resumenItems, totalPedido } from '@/lib/pedidos';
import { etiquetaMedio, type Pedido, type RespuestaPedidos } from '@/lib/tipos';
import { ICONO_MEDIO_NEGOCIO } from './hoja-cobro';
import { InsigniaPedido } from './hoja-pedido';
import { usePedidos } from './pedidos';

type Vista = 'cobrar' | 'hoy';

export function PantallaPedidos() {
  const { estado, puedeEditar } = useDatos();
  const { pedidos, hoy, cobradoHoy, error, observar, abrirToma, verPedido, pedirDia } = usePedidos();
  const params = useSearchParams();
  const router = useRouter();
  // ?dia=AAAA-MM-DD: los pedidos de otro día (desde el recibo de "Ventas del día" en Movimientos)
  const dia = /^\d{4}-\d{2}-\d{2}$/.test(params.get('dia') ?? '') ? params.get('dia')! : null;
  const [delDia, setDelDia] = useState<RespuestaPedidos | null>(null);
  const [vista, setVista] = useState<Vista>('cobrar');
  const [elegida, setElegida] = useState(false);

  useEffect(() => observar(), [observar]);

  useEffect(() => {
    if (!dia) { setDelDia(null); return; }
    let vigente = true;
    setDelDia(null);
    pedirDia(dia).then(r => { if (vigente) setDelDia(r); }).catch(() => {});
    return () => { vigente = false; };
  }, [dia, pedirDia]);

  const porCobrarLista = useMemo(() => (pedidos ?? []).filter(p => estadoPedido(p) === 'por-cobrar').sort((a, b) => a.id - b.id), [pedidos]);
  const deHoy = useMemo(() => (pedidos ?? []).filter(p => p.dia === hoy).sort((a, b) => b.id - a.id), [pedidos, hoy]);
  const totalPorCobrar = porCobrarLista.reduce((s, p) => s + porCobrar(p), 0);
  const activosHoy = deHoy.filter(p => !p.cancelado);
  const pagadosHoy = activosHoy.filter(p => estadoPedido(p) === 'pagado').length;
  const canceladosHoy = deHoy.length - activosHoy.length;
  // Cómo entró la plata hoy: los ingresos "Ventas del día" de hoy, uno por medio de pago
  const porMedio = estado.movimientos.filter(m => m.ventas_dia && m.fecha === hoy).sort((a, b) => b.valor - a.valor);

  // Al entrar: si no hay nada por cobrar, se muestra lo de hoy (hasta que la persona elija una lista)
  useEffect(() => {
    if (!elegida && pedidos) setVista(porCobrarLista.length ? 'cobrar' : 'hoy');
  }, [elegida, pedidos, porCobrarLista.length]);

  const yo = miembroDe(estado, estado.yo);
  const nombre = estado.cuaderno?.nombre ?? estado.config.hogar;
  const sinProductos = !estado.productos.some(p => !p.archivado);
  const lista = vista === 'cobrar' ? porCobrarLista : deHoy;

  return (
    <>
      <EncabezadoPantalla
        izquierda={
          <Link href="/cuadernos" aria-label="Cambiar de cuaderno" title="Cambiar de cuaderno"
            className="foco grid size-11 shrink-0 place-items-center rounded-full bg-ink text-[13px] font-bold text-on-ink transition active:scale-[0.96]">
            {yo ? iniciales(yo.nombre) : <Store className="size-5" />}
          </Link>
        }
        titulo={yo ? `Hola, ${primerNombre(yo.nombre)}` : nombre}
        subtitulo={<>Pedidos de <b className="font-semibold text-ink">{nombre}</b></>}
        derecha={
          <>
            <span className="hidden min-[420px]:block"><EstadoConexion className="h-9 rounded-full border border-line bg-surface px-3 font-semibold" /></span>
            <BotonTema />
            <BotonCircular etiqueta="Ajustes" href="/ajustes" className="lg:hidden"><Settings /></BotonCircular>
          </>
        }
      />

      <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start lg:gap-6">
        {/* Lo vendido hoy */}
        <div className="flex min-w-0 flex-col gap-4 lg:col-span-5">
          <section className="relative flex flex-col gap-5 lg:grano lg:rounded-3xl lg:bg-surface/70 lg:p-6 lg:shadow-card lg:backdrop-blur-xl"
            aria-label={`Vendido hoy: ${numero(cobradoHoy)} pesos. ${activosHoy.length} pedidos hoy y ${numero(totalPorCobrar)} pesos por cobrar`}>
            <div className="flex flex-col gap-3">
              <EtiquetaHeroe icono={Store}>Vendido hoy</EtiquetaHeroe>
              {pedidos ? <CifraHeroe valor={cobradoHoy} /> : <Esqueleto className="h-[58px] w-2/3" />}
              <p className="text-[13px] text-muted">{hoy ? `${fechaLarga(hoy)} · lo que ya entró, por cualquier medio` : 'Lo que ya entró hoy, por cualquier medio'}</p>
            </div>
            <FilaChips>
              <ChipDato tono="ink" valor={activosHoy.length} de={activosHoy.length === 1 ? ' pedido hoy' : ' pedidos hoy'} />
              <ChipDato tono={totalPorCobrar > 0 ? 'accent' : 'pos'} valor={copCorto(totalPorCobrar)} de=" por cobrar" titulo="Lo que falta por cobrar de todos los pedidos, de cualquier día" />
            </FilaChips>
            {puedeEditar ? (
              <AccionesHeroe>
                <BotonHeroe icono={Plus} onClick={() => abrirToma()}>Nuevo pedido</BotonHeroe>
                <BotonHeroe variante="secundario" icono={Package} href="/productos">Productos</BotonHeroe>
              </AccionesHeroe>
            ) : (
              <AccionesHeroe><BotonHeroe href="/movimientos" variante="secundario">Ver movimientos</BotonHeroe></AccionesHeroe>
            )}
          </section>

          <div className="grid grid-cols-2 gap-3">
            <TarjetaDato
              titulo="Por cobrar"
              color="ambar"
              subtitulo={porCobrarLista.length === 0 ? 'Nada pendiente' : `${porCobrarLista.length} ${porCobrarLista.length === 1 ? 'pedido' : 'pedidos'}`}
              valor={partirMonto(copCorto(totalPorCobrar))[0]}
              unidad={partirMonto(copCorto(totalPorCobrar))[1]}
              onClick={() => { setElegida(true); setVista('cobrar'); }}
              activa={!dia && vista === 'cobrar'}
              visual={<BarraDato valor={cobradoHoy + totalPorCobrar > 0 ? totalPorCobrar / (cobradoHoy + totalPorCobrar) : 0} color="ambar" />}
              etiqueta={`Por cobrar: ${cop(totalPorCobrar)} en ${porCobrarLista.length} pedidos. Ver la lista`}
            />
            <TarjetaDato
              titulo="Pedidos de hoy"
              color="turquesa"
              subtitulo={`${pagadosHoy} ${pagadosHoy === 1 ? 'pagado' : 'pagados'}${canceladosHoy ? ` · ${canceladosHoy} ${canceladosHoy === 1 ? 'cancelado' : 'cancelados'}` : ''}`}
              valor={activosHoy.length}
              unidad={activosHoy.length === 1 ? 'pedido' : 'pedidos'}
              onClick={() => { setElegida(true); setVista('hoy'); }}
              activa={!dia && vista === 'hoy'}
              visual={<BarraDato valor={activosHoy.length ? pagadosHoy / activosHoy.length : 0} color="turquesa" />}
              etiqueta={`Hoy van ${activosHoy.length} pedidos, ${pagadosHoy} pagados. Ver la lista`}
            />
          </div>

          {porMedio.length > 0 && (
            <Tarjeta titulo="Cómo entró hoy" subtitulo="Lo cobrado, por medio de pago">
              <ul className="flex flex-col gap-3">
                {porMedio.map(m => {
                  const Icono = ICONO_MEDIO_NEGOCIO[m.medio] ?? Store;
                  return (
                    <li key={m.id} className="flex items-center gap-3">
                      <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-pos-soft text-pos-text"><Icono className="size-5" strokeWidth={1.9} /></span>
                      <span className="min-w-0 flex-1 truncate text-[14px] font-semibold">{etiquetaMedio(m.medio)}</span>
                      <span className="shrink-0 text-[14px] font-bold tabular-nums text-pos-text">+{cop(m.valor)}</span>
                    </li>
                  );
                })}
              </ul>
            </Tarjeta>
          )}
        </div>

        {/* Las listas */}
        <div className="min-w-0 lg:col-span-7">
          {dia ? (
            <Tarjeta sinPadding titulo={`Pedidos del ${fechaLarga(dia).toLowerCase()}`}
              subtitulo={delDia ? `${delDia.pedidos.length} ${delDia.pedidos.length === 1 ? 'pedido' : 'pedidos'} · cobrado ese día ${cop(delDia.cobrado)}` : 'Cargando…'}
              accion={
                <button type="button" onClick={() => router.replace('/')}
                  className="foco inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-surface-2 px-3.5 text-[13px] font-semibold text-ink transition hover:bg-surface-3">
                  <ArrowLeft className="size-4" /> Hoy
                </button>
              }>
              <div className="px-3 pb-4 lg:px-4">
                {!delDia ? <Cargando /> : delDia.pedidos.length === 0
                  ? <Vacio icono={ClipboardList} titulo="No hubo pedidos ese día" />
                  : <ul className="flex flex-col">{delDia.pedidos.map(p => <FilaPedido key={p.id} p={p} onClick={() => verPedido(p)} />)}</ul>}
              </div>
            </Tarjeta>
          ) : (
            <Tarjeta sinPadding titulo={vista === 'cobrar' ? 'Por cobrar' : 'Hoy'}
              subtitulo={vista === 'cobrar' ? 'De cualquier día, los más viejos primero' : 'Pagados o no, los más nuevos primero'}
              accion={
                <div className="hidden sm:block">
                  <SelectorVista vista={vista} onChange={v => { setElegida(true); setVista(v); }} nCobrar={porCobrarLista.length} nHoy={deHoy.length} className="w-[280px]" />
                </div>
              }>
              <div className="-mt-1 px-5 pb-1 sm:hidden">
                <SelectorVista vista={vista} onChange={v => { setElegida(true); setVista(v); }} nCobrar={porCobrarLista.length} nHoy={deHoy.length} className="w-full" />
              </div>
              <div className="px-3 pb-4 lg:px-4">
                {error && !pedidos && <p role="alert" className="m-2 rounded-2xl bg-neg-soft p-3 text-[13px] font-semibold text-neg-text">{error}</p>}
                {!pedidos && !error && <Cargando />}
                {pedidos && lista.length === 0 && (
                  sinProductos && deHoy.length === 0 ? (
                    <Vacio icono={Package} titulo="Empieza por tus productos"
                      texto="Crea lo que vendes con su precio. Después tomar un pedido es tocar los productos y ver el total."
                      accion={puedeEditar ? <BotonPrimario href="/productos"><Plus /> Crear productos</BotonPrimario> : undefined} />
                  ) : vista === 'cobrar' ? (
                    <Vacio icono={ClipboardList} titulo="Nada por cobrar" texto="Todos los pedidos están pagados."
                      accion={puedeEditar ? <BotonPrimario onClick={() => abrirToma()}><Plus /> Nuevo pedido</BotonPrimario> : undefined} />
                  ) : (
                    <Vacio icono={ClipboardList} titulo="Aún no hay pedidos hoy" texto="Toca los productos, mira el total y guárdalo: se cobra ahí mismo o después."
                      accion={puedeEditar ? <BotonPrimario onClick={() => abrirToma()}><Plus /> Tomar el primero</BotonPrimario> : undefined} />
                  )
                )}
                {pedidos && lista.length > 0 && (
                  <ul className="mt-1 flex flex-col">{lista.map(p => <FilaPedido key={p.id} p={p} onClick={() => verPedido(p)} conDia={vista === 'cobrar' && p.dia !== hoy} />)}</ul>
                )}
              </div>
            </Tarjeta>
          )}
        </div>
      </div>
    </>
  );
}

function SelectorVista({ vista, onChange, nCobrar, nHoy, className }: { vista: Vista; onChange: (v: Vista) => void; nCobrar: number; nHoy: number; className?: string }) {
  return (
    <Segmentado etiqueta="Qué pedidos ver" valor={vista} onChange={onChange} className={className}
      opciones={[{ valor: 'cobrar', etiqueta: `Por cobrar${nCobrar ? ` (${nCobrar})` : ''}` }, { valor: 'hoy', etiqueta: `Hoy${nHoy ? ` (${nHoy})` : ''}` }]} />
  );
}

function Cargando() {
  return (
    <div className="flex flex-col gap-2 p-2" aria-busy="true" aria-label="Cargando pedidos">
      {[0, 1, 2].map(i => <Esqueleto key={i} className="h-[68px] rounded-2xl" />)}
    </div>
  );
}

/** Un pedido en la lista: número en el tile, mesa o nombre, lo que lleva, el total y su estado. */
function FilaPedido({ p, onClick, conDia }: { p: Pedido; onClick: () => void; conDia?: boolean }) {
  const total = totalPedido(p);
  return (
    <li>
      <button type="button" onClick={onClick}
        className={cx('foco flex w-full items-center gap-3 rounded-2xl px-2 py-2.5 text-left transition hover:bg-surface-2', p.cancelado && 'opacity-60')}>
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-surface-2 text-[13px] font-bold tabular-nums text-ink-2">#{p.numero}</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[14px] font-semibold">{p.etiqueta || `Pedido #${p.numero}`}</span>
          <span className="block truncate text-[12px] text-muted">{resumenItems(p.items)}</span>
          <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
            <InsigniaPedido p={p} />
            <span className="text-[11px] text-muted">{conDia ? cuando(p.creado) : cuando(p.creado).replace(/^hoy /, '')}</span>
          </span>
        </span>
        <span className={cx('shrink-0 text-[15px] font-bold tabular-nums', p.cancelado && 'line-through')}>{cop(total)}</span>
      </button>
    </li>
  );
}
