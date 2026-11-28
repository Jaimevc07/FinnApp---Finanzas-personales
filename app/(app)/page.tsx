'use client';
// Inicio: saludo, lo esencial del mes (cuánto queda, lo que entró y salió, por gastar y fuera del plan) y sus movimientos.
import { Calculator, ChevronRight, History, Minus, Plus, Settings, Wallet } from 'lucide-react';
import Link from 'next/link';
import { Suspense } from 'react';
import { PantallaPedidos } from '@/components/negocio/pantalla-pedidos';
import { AvisoMesFuera } from '@/components/aviso-mes';
import { MovimientosDelMes } from '@/components/resumen-inicio';
import { diasRestantes, etiquetaMes, mesActual } from '@/lib/meses';
import { useDatos } from '@/components/proveedor';
import { SelectorPeriodo } from '@/components/selector-periodo';
import { ConDatos } from '@/components/shell';
import { BotonCircular } from '@/components/ui/botones';
import { AccionesHeroe, BarraDato, BotonHeroe, ChipDato, CifraHeroe, EtiquetaHeroe, FilaChips, TarjetaDato, partirMonto } from '@/components/ui/heroe';
import { BotonTema } from '@/components/boton-tema';
import { EstadoConexion } from '@/components/navegacion';
import { iniciales as inicialesDe, miembroDe, primerNombre } from '@/lib/miembros';
import { EncabezadoPantalla } from '@/components/ui/estructura';
import { planVsReal, tablero } from '@/lib/calculos';
import { cop, copCorto, numero } from '@/lib/formato';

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
  const t = tablero(estado, filas);
  const hoy = mesActual();
  const real = planVsReal(estado, periodoId, fila);
  const ultimo = estado.periodos.at(-1);
  const c = estado.config;
  if (!fila) return null;

  const mes = fila.periodo.etiqueta;
  const iniciales = c.hogar.replace(/^Hogar\s+/i, '').split(/\s*&\s*|\s+y\s+/).map(x => x[0]).join('&').slice(0, 3);
  // En el mes en curso: cuánto falta por gastar por día hasta fin de mes.
  const dias = periodoId === hoy ? diasRestantes() : 0;
  const balance = real.ingresos - real.egresos;
  const negativo = Math.round(balance) < 0;
  const pctGastado = real.ingresos > 0 ? Math.round((real.egresos / real.ingresos) * 100) : null;
  const fuera = Math.round(real.fueraDelPlan) > 0;

  const yo = miembroDe(estado, estado.yo);
  const gastadoPlan = real.plan > 0 ? real.enPlan / real.plan : 0;

  return (
    <>
      <EncabezadoPantalla
        izquierda={
          <Link href="/cuadernos" aria-label="Cambiar de cuaderno" title="Cambiar de cuaderno"
            className="foco grid size-11 shrink-0 place-items-center rounded-full bg-ink text-[13px] font-bold text-on-ink transition active:scale-[0.96]">
            {yo ? inicialesDe(yo.nombre) : iniciales || 'FH'}
          </Link>
        }
        titulo={yo ? `Hola, ${primerNombre(yo.nombre)}` : estado.cuaderno?.nombre ?? c.hogar}
        subtitulo={yo ? <>Qué bueno verte · <b className="font-semibold text-ink">{estado.cuaderno?.nombre ?? c.hogar}</b></> : <>Plan de <b className="font-semibold text-ink">{estado.periodos[0]?.etiqueta} a {ultimo?.etiqueta}</b></>}
        derecha={
          <>
            <span className="hidden min-[420px]:block"><EstadoConexion className="h-9 rounded-full border border-line bg-surface px-3 font-semibold" /></span>
            <BotonTema />
            <BotonCircular etiqueta="Ajustes" href="/ajustes" className="lg:hidden"><Settings /></BotonCircular>
          </>
        }
      />

      {!estado.periodos.some(p => p.id === hoy) && (
        <div className="mt-4 empty:hidden">
          <AvisoMesFuera
            mesId={hoy}
            titulo={`Estamos en ${etiquetaMes(hoy)} y no está en el plan`}
            texto={`El plan va de ${estado.periodos[0]?.etiqueta} a ${ultimo?.etiqueta}. Agrégalo para presupuestar el mes en curso y que cuenten los movimientos que registres.`}
          />
        </div>
      )}

      <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start lg:gap-6">
        {/* Lo esencial del mes */}
        <div className="flex min-w-0 flex-col gap-4 lg:col-span-5">
          <section className="flex relative flex-col gap-5 lg:grano lg:rounded-3xl lg:bg-surface/70 lg:p-6 lg:shadow-card lg:backdrop-blur-xl"
            aria-label={`${mes}: entró ${numero(real.ingresos)} pesos y salió ${numero(real.egresos)}. ${negativo ? 'Faltan' : 'Quedan'} ${numero(Math.abs(balance))}`}>
            <SelectorPeriodo />
            <div className="flex flex-col gap-3">
              <EtiquetaHeroe icono={Wallet}>{negativo ? `Falta en ${mes}` : `Les queda en ${mes}`}</EtiquetaHeroe>
              <CifraHeroe valor={balance} de={real.ingresos > 0 ? `/ ${copCorto(real.ingresos)}` : undefined} />
              <p className="text-[13px] text-muted">
                {pctGastado === null ? `Aún no registran ingresos de ${mes}` : `Gastaron el ${pctGastado} % de lo que entró`}
              </p>
            </div>
            <FilaChips>
              <ChipDato tono="pos" valor={`+${copCorto(real.ingresos)}`} de=" entró" />
              <ChipDato tono="neg" valor={`−${copCorto(real.egresos)}`} de=" salió" />
              {dias > 0 && <ChipDato tono="accent" valor={dias} de={dias === 1 ? ' día' : ' días'} titulo="Días que faltan para terminar el mes" />}
            </FilaChips>
            {puedeEditar ? (
              <AccionesHeroe>
                <BotonHeroe icono={Plus} onClick={() => abrirRegistro(null, 'ingreso')}>Ingreso</BotonHeroe>
                <BotonHeroe variante="secundario" icono={Minus} onClick={() => abrirRegistro(null, 'egreso')}>Gasto</BotonHeroe>
              </AccionesHeroe>
            ) : (
              <AccionesHeroe><BotonHeroe href="/movimientos" icono={History}>Ver movimientos</BotonHeroe></AccionesHeroe>
            )}
          </section>

          {t.vacio && (
            <Link href="/presupuesto" className="foco flex items-center gap-3 rounded-3xl bg-surface p-4 shadow-card transition hover:-translate-y-0.5">
              <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-accent-soft text-accent-strong"><Calculator className="size-5" /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-[14px] font-semibold">El presupuesto de {mes} está en $ 0</span>
                <span className="block text-[12px] text-muted">Ármenlo para saber cuánto pueden gastar</span>
              </span>
              <ChevronRight className="size-5 shrink-0 text-muted" />
            </Link>
          )}

          <div className="grid grid-cols-2 gap-3">
            <TarjetaDato
              href="/movimientos"
              titulo="Por gastar"
              color="azul"
              subtitulo={dias > 0 && real.pendiente > 0 ? `${copCorto(real.pendiente / dias)} por día` : 'Del presupuesto'}
              valor={partirMonto(copCorto(real.pendiente))[0]}
              unidad={partirMonto(copCorto(real.pendiente))[1]}
              visual={<BarraDato valor={gastadoPlan} color="azul" />}
              etiqueta={`Falta por gastar ${cop(real.pendiente)}${dias > 0 && real.pendiente > 0 ? `, ${cop(real.pendiente / dias)} por día` : ''}`}
            />
            <TarjetaDato
              href="/movimientos"
              titulo="Fuera del plan"
              color={fuera ? 'rosa' : 'turquesa'}
              subtitulo={fuera ? 'Sin ítem o de más' : 'Todo en el plan'}
              valor={fuera ? `−${partirMonto(copCorto(real.fueraDelPlan))[0]}` : '$0'}
              unidad={fuera ? partirMonto(copCorto(real.fueraDelPlan))[1] : undefined}
              tono={fuera ? 'neg' : undefined}
              visual={<BarraDato valor={real.plan > 0 ? real.fueraDelPlan / real.plan : fuera ? 1 : 0} tono={fuera ? 'neg' : 'pos'} />}
              etiqueta={fuera ? `Fuera del plan ${cop(real.fueraDelPlan)}: gastos sin ítem o que pasan su tope` : 'Todo dentro del presupuesto'}
            />
          </div>
        </div>

        {/* Movimientos */}
        <div className="flex min-w-0 flex-col gap-5 lg:col-span-7">
          <MovimientosDelMes />
        </div>
      </div>
    </>
  );
}
