'use client';
// Inicio estilo billetera: encabezado centrado, lo que les queda en el mes como número protagonista, 4 baldosas
// de acción, "Este mes" y "Actividad" lado a lado, la tarjeta metálica del mes asomando y, montado encima,
// el panel de bolsillos (metas) con los avisos y los movimientos del mes.
import { ArrowUpRight, Calculator, ChevronRight, CircleCheck, CirclePause, History, Minus, Plus, Settings, ShoppingCart, TriangleAlert, Wallet } from 'lucide-react';
import Link from 'next/link';
import { Suspense, useState } from 'react';
import { PantallaPedidos } from '@/components/negocio/pantalla-pedidos';
import { AvisoMesFuera } from '@/components/aviso-mes';
import { HojaMeta } from '@/components/metas';
import { AvisoPagos, BotonCalendarioPagos, HojaCalendarioPagos } from '@/components/pagos';
import { MovimientosDelMes } from '@/components/resumen-inicio';
import { diasRestantes, etiquetaMes, mesActual } from '@/lib/meses';
import { useDatos } from '@/components/proveedor';
import { SelectorPeriodo } from '@/components/selector-periodo';
import { ConDatos } from '@/components/shell';
import { BotonCircular } from '@/components/ui/botones';
import { BolsilloNuevo, FilaMini, MontoChico, PanelInferior, RejillaBolsillos, TarjetaBolsillo, TarjetaMini } from '@/components/ui/baldosas';
import { CifraHeroe, EtiquetaHeroe, FilaPastillas, NotaHeroe, PastillaHeroe } from '@/components/ui/heroe';
import { TarjetaFin } from '@/components/ui/tarjeta-fin';
import { BotonTema } from '@/components/boton-tema';
import { iniciales as inicialesDe, miembroDe, primerNombre } from '@/lib/miembros';
import { calcularMetas, movimientosDe, planVsReal, tablero } from '@/lib/calculos';
import { cop, copCorto, numero } from '@/lib/formato';
import { iconoDe, iconoMeta } from '@/lib/iconos';
import { colorCategoria } from '@/lib/colores';
import { comercioDeMovimiento } from '@/lib/comercios';
import { LogoComercio } from '@/components/ui/logo-comercio';
import type { Meta } from '@/lib/tipos';

export default function Inicio() {
  return (
    <ConDatos>
      <SegunCuaderno />
    </ConDatos>
  );
}

/** En un cuaderno de negocio el inicio son los pedidos; en uno de hogar, el tablero del mes. */
function SegunCuaderno() {
  const { esNegocio } = useDatos();
  return esNegocio ? <Suspense><PantallaPedidos /></Suspense> : <Tablero />;
}

function Tablero() {
  const { estado, fila, filas, periodoId, abrirRegistro, puedeEditar } = useDatos();
  const [hojaMeta, setHojaMeta] = useState<{ abierta: boolean; meta: Meta | null }>({ abierta: false, meta: null });
  const [calendario, setCalendario] = useState(false);
  const t = tablero(estado, filas);
  const hoy = mesActual();
  const real = planVsReal(estado, periodoId, fila);
  const ultimo = estado.periodos.at(-1);
  const c = estado.config;
  if (!fila) return null;

  const mes = fila.periodo.etiqueta;
  // "enero", "febrero"… (el periodo es AAAA-MM)
  const mesLargo = new Date(Number(periodoId.slice(0, 4)), Number(periodoId.slice(5, 7)) - 1, 1).toLocaleString('es-CO', { month: 'long' });
  const iniciales = c.hogar.replace(/^Hogar\s+/i, '').split(/\s*&\s*|\s+y\s+/).map(x => x[0]).join('&').slice(0, 3);
  const dias = periodoId === hoy ? diasRestantes() : 0;
  const balance = real.ingresos - real.egresos;
  const negativo = Math.round(balance) < 0;
  const pctGastado = real.ingresos > 0 ? Math.round((real.egresos / real.ingresos) * 100) : null;
  const fuera = Math.round(real.fueraDelPlan) > 0;
  const yo = miembroDe(estado, estado.yo);
  const metas = calcularMetas(estado, filas, periodoId);
  // Lo último que se registró primero
  const recientes = [...movimientosDe(estado, periodoId)]
    .sort((a, b) => (b.creado ?? '').localeCompare(a.creado ?? '') || b.id - a.id)
    .slice(0, 3);

  return (
    <>
      {/* Encabezado bajo sobre el fondo de la app y, debajo, la tarjeta negra del saldo de lado a lado */}
      <div className="-mx-4 lg:mx-0 lg:mt-6">
        <header className="flex items-center justify-between gap-3 px-4 pt-[max(env(safe-area-inset-top),6px)] pb-2 lg:px-0 lg:pt-0">
          <Link href="/cuadernos" aria-label={`Cuaderno ${estado.cuaderno?.nombre ?? c.hogar}. Cambiar de cuaderno`}
            className="foco group -ml-1 flex min-h-11 min-w-0 items-center gap-2.5 rounded-full py-1 pr-2 pl-1 transition hover:bg-surface active:scale-[0.98]">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-ink text-[11px] font-extrabold text-on-ink" aria-hidden>
              {yo ? inicialesDe(yo.nombre) : iniciales || 'FH'}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-[11px] font-medium leading-tight text-muted">{yo ? `Hola, ${primerNombre(yo.nombre)}` : 'Cuaderno'}</span>
              <span className="flex min-w-0 items-center gap-0.5 text-[15px] font-semibold leading-tight">
                <span className="truncate">{estado.cuaderno?.nombre ?? c.hogar}</span>
                <ChevronRight className="size-4 shrink-0 text-muted transition group-hover:translate-x-0.5" aria-hidden />
              </span>
            </span>
          </Link>
          <div className="-mr-2 flex shrink-0 items-center">
            <BotonCalendarioPagos onAbrir={() => setCalendario(true)} />
            <BotonTema fantasma />
            <BotonCircular fantasma etiqueta="Ajustes" href="/ajustes" className="lg:hidden"><Settings /></BotonCircular>
          </div>
        </header>

        <div className="zona-oscura relative rounded-[24px] px-4 pt-1.5 pb-4 lg:px-6 lg:pt-3 lg:pb-5">
          <div className="lg:grid lg:grid-cols-12 lg:items-end lg:gap-6">
            <section className="flex flex-col lg:col-span-7"
              aria-label={`${mes}: entró ${numero(real.ingresos)} pesos y salió ${numero(real.egresos)}. ${negativo ? 'Faltan' : 'Quedan'} ${numero(Math.abs(balance))}`}>
              <SelectorPeriodo />
              <EtiquetaHeroe className="mt-2">{negativo ? `Falta en ${mesLargo}` : `Les queda en ${mesLargo}`}</EtiquetaHeroe>
              <CifraHeroe compacta className="mt-0.5" valor={balance} />
              <NotaHeroe className="mt-1" info={`Es lo que entró menos lo que salió en ${mes}, según los movimientos que registraron${dias > 0 ? `. Faltan ${dias} ${dias === 1 ? 'día' : 'días'} para terminar el mes` : ''}.`}>
                {pctGastado === null ? `Aún no registran ingresos de ${mes}` : `Gastaron el ${pctGastado} % de lo que entró`}
              </NotaHeroe>
            </section>

            <FilaPastillas className="mt-3.5 lg:col-span-5 lg:mt-0 lg:justify-end">
              {puedeEditar ? (
                <>
                  <PastillaHeroe icono={Plus} onClick={() => abrirRegistro(null, 'ingreso')}>Ingreso</PastillaHeroe>
                  <PastillaHeroe icono={Minus} onClick={() => abrirRegistro(null, 'egreso')}>Gasto</PastillaHeroe>
                </>
              ) : (
                <>
                  <PastillaHeroe icono={History} href="/movimientos">Movimientos</PastillaHeroe>
                  <PastillaHeroe icono={Calculator} href="/presupuesto">Presupuesto</PastillaHeroe>
                </>
              )}
              <PastillaHeroe icono={ArrowUpRight} href="/plan">Deudas</PastillaHeroe>
              <PastillaHeroe icono={ShoppingCart} href="/listas">Listas</PastillaHeroe>
            </FilaPastillas>
          </div>
        </div>
      </div>

      {/* Recordatorio de pagos: se cierra con la X y vuelve si otro pago se acerca */}
      <div className="mt-3 empty:hidden">
        <AvisoPagos onAbrir={() => setCalendario(true)} />
      </div>

      {!estado.periodos.some(p => p.id === hoy) && (
        <div className="mt-4 empty:hidden">
          <AvisoMesFuera
            mesId={hoy}
            titulo={`Estamos en ${etiquetaMes(hoy)} y no está en el plan`}
            texto={`El plan va de ${estado.periodos[0]?.etiqueta} a ${ultimo?.etiqueta}. Agrégalo para presupuestar el mes en curso y que cuenten los movimientos que registres.`}
          />
        </div>
      )}

      <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 lg:items-start lg:gap-6">
        {/* Lo esencial del mes */}
        <div className="flex min-w-0 flex-col lg:col-span-5">
          <div className="grid grid-cols-2 gap-2">
            <TarjetaMini titulo="Este mes" href="/movimientos"
              etiqueta={`Este mes: entró ${cop(real.ingresos)}, salió ${cop(real.egresos)} y faltan por gastar ${cop(real.pendiente)}`}>
              <FilaMini etiqueta="Entró" valor={`+${copCorto(real.ingresos)}`} tono="pos" />
              <FilaMini etiqueta="Salió" valor={`−${copCorto(real.egresos)}`} tono="neg" />
              <FilaMini etiqueta={dias > 0 && real.pendiente > 0 ? `Por gastar · ${copCorto(real.pendiente / dias)}/día` : 'Por gastar'} valor={copCorto(real.pendiente)} />
            </TarjetaMini>
            <TarjetaMini titulo="Actividad" href="/movimientos" etiqueta="Actividad: últimos movimientos del mes">
              {recientes.length === 0 ? (
                <span className="text-[12.5px] leading-snug text-muted">Aún no registran movimientos en {mes}</span>
              ) : recientes.map(m => {
                const Icono = iconoDe(m.categoria, estado.categorias);
                const ingreso = m.tipo === 'ingreso';
                const comercio = comercioDeMovimiento(m);
                return (
                  <FilaMini key={m.id} etiqueta={m.descripcion} tono={ingreso ? 'pos' : 'ink'}
                    valor={`${ingreso ? '+' : '−'}${copCorto(m.valor)}`}
                    icono={comercio ? <LogoComercio comercio={comercio} tamano="xs" /> :
                      <span data-cat={ingreso ? undefined : colorCategoria(m.categoria, estado.categorias)}
                        className={`grid size-[18px] shrink-0 place-items-center rounded-md ${ingreso ? 'bg-pos-soft text-pos-text' : ''}`} aria-hidden>
                        <Icono className="size-[11px]" strokeWidth={2.4} />
                      </span>
                    } />
                );
              })}
            </TarjetaMini>
          </div>

          <TarjetaFin className="mx-1.5 mt-4" mes={mes} cobro={fila.periodo.cobro} ingresosPlan={fila.ingresos}
            ingresosReal={real.ingresos} egresosReal={real.egresos} porGastar={real.pendiente} fueraDelPlan={real.fueraDelPlan} />
        </div>

        {/* Bolsillos, avisos y movimientos */}
        <div className="flex min-w-0 flex-col lg:col-span-7">
          <PanelInferior titulo="Bolsillos" accion={<Link href="/plan" className="foco -my-2 inline-flex h-11 items-center rounded-full px-2 text-[13px] font-semibold text-muted hover:text-ink">Ver todo</Link>}>
            <RejillaBolsillos>
              {metas.map(m => {
                const Icono = iconoMeta(m.meta);
                return (
                  <TarjetaBolsillo key={m.meta.id} icono={Icono} nombre={m.meta.nombre}
                    onClick={puedeEditar ? () => setHojaMeta({ abierta: true, meta: m.meta }) : undefined}
                    href={puedeEditar ? undefined : '/plan'}
                    etiqueta={`${m.meta.nombre}: ${cop(m.actual)} de ${cop(m.meta.objetivo)}, ${Math.round(m.pct * 100)} %`}
                    detalle={m.pausada
                      ? <span className="flex items-center gap-1 text-muted"><CirclePause className="size-3.5" /> En pausa</span>
                      : m.cumplida
                        ? <span className="flex items-center gap-1 text-pos-text"><CircleCheck className="size-3.5" /> Se cumple</span>
                        : <span className="flex items-center gap-1 text-pos-text"><ArrowUpRight className="size-3.5" strokeWidth={2.4} /> {Math.round(m.pct * 100)} % de la meta</span>}
                    valor={<MontoChico texto={cop(m.actual)} />}
                  />
                );
              })}
              {puedeEditar
                ? <BolsilloNuevo etiqueta="Nueva meta" onClick={() => setHojaMeta({ abierta: true, meta: null })} />
                : metas.length === 0 && <BolsilloNuevo etiqueta="Ver metas" href="/plan" />}
            </RejillaBolsillos>

            {(fuera || t.vacio) && (
              <div className="mt-2 flex flex-col gap-2">
                {fuera && (
                  <Link href="/movimientos" className="foco flex items-center gap-3 rounded-[20px] bg-surface p-3.5 shadow-card transition hover:bg-surface-2">
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-bg text-neg-text"><TriangleAlert className="size-[18px]" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[14px] font-bold text-neg-text">−{copCorto(real.fueraDelPlan)} fuera del plan</span>
                      <span className="block text-[12px] text-muted">Gastos sin ítem del presupuesto o que pasan su tope</span>
                    </span>
                    <ChevronRight className="size-5 shrink-0 text-muted" />
                  </Link>
                )}
                {t.vacio && (
                  <Link href="/presupuesto" className="foco flex items-center gap-3 rounded-[20px] bg-surface p-3.5 shadow-card transition hover:bg-surface-2">
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-bg text-ink"><Wallet className="size-[18px]" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[14px] font-bold">El presupuesto de {mes} está en $ 0</span>
                      <span className="block text-[12px] text-muted">Ármenlo para saber cuánto pueden gastar</span>
                    </span>
                    <ChevronRight className="size-5 shrink-0 text-muted" />
                  </Link>
                )}
              </div>
            )}

            <div className="mt-5">
              <MovimientosDelMes />
            </div>
          </PanelInferior>
        </div>
      </div>

      <HojaCalendarioPagos abierta={calendario} onCerrar={() => setCalendario(false)} />
      <HojaMeta meta={hojaMeta.meta} abierta={hojaMeta.abierta} onCerrar={() => setHojaMeta(h => ({ ...h, abierta: false }))} />
    </>
  );
}
