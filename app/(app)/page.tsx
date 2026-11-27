'use client';
// Inicio: lo esencial del mes (balance, lo que entró y salió, tres cifras del plan) y sus movimientos.
import { ArrowDownLeft, ArrowUpRight, BookOpen, Calculator, CircleAlert, History, Hourglass, Settings, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { AvisoMesFuera } from '@/components/aviso-mes';
import { MovimientosDelMes } from '@/components/resumen-inicio';
import { diasRestantes, etiquetaMes, mesActual } from '@/lib/meses';
import { useDatos } from '@/components/proveedor';
import { SelectorPeriodo } from '@/components/selector-periodo';
import { ConDatos } from '@/components/shell';
import { BotonCircular, cx } from '@/components/ui/botones';
import { EncabezadoPantalla } from '@/components/ui/estructura';
import { planVsReal, tablero } from '@/lib/calculos';
import { conSigno, cop, copCorto, numero } from '@/lib/formato';

export default function Inicio() {
  return (
    <ConDatos>
      <Tablero />
    </ConDatos>
  );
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

  return (
    <>
      <EncabezadoPantalla
        izquierda={
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-ink text-[12px] font-bold text-on-ink" aria-hidden>
            {iniciales || 'FH'}
          </span>
        }
        titulo={estado.cuaderno?.nombre ?? c.hogar}
        subtitulo={<>Plan de <b className="font-semibold text-ink">{estado.periodos[0]?.etiqueta} a {ultimo?.etiqueta}</b></>}
        derecha={
          <>
            <BotonCircular etiqueta="Cambiar de cuaderno" href="/cuadernos" className="lg:hidden"><BookOpen /></BotonCircular>
            <BotonCircular etiqueta="Movimientos" href="/movimientos"><History /></BotonCircular>
            <BotonCircular etiqueta="Ajustes" href="/ajustes" className="lg:hidden"><Settings /></BotonCircular>
          </>
        }
      />

      {!estado.periodos.some(p => p.id === hoy) && (
        <div className="mt-4">
          <AvisoMesFuera
            mesId={hoy}
            titulo={`Estamos en ${etiquetaMes(hoy)} y no está en el plan`}
            texto={`El plan va de ${estado.periodos[0]?.etiqueta} a ${ultimo?.etiqueta}. Agrégalo para presupuestar el mes en curso y que cuenten los movimientos que registres.`}
          />
        </div>
      )}

      <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start lg:gap-6">
        {/* Lo esencial del mes */}
        <div className="flex flex-col gap-3 lg:sticky lg:top-6 lg:col-span-5">
          <SelectorPeriodo className="mb-1 lg:justify-start" />

          <section
            className="rounded-3xl bg-surface p-5 shadow-card lg:p-6"
            aria-label={`${mes}: entró ${numero(real.ingresos)} pesos y salió ${numero(real.egresos)}. ${negativo ? 'Faltan' : 'Quedan'} ${numero(Math.abs(balance))}`}
          >
            <p className="text-[13px] font-medium text-muted">{negativo ? `Falta en ${mes}` : `Les queda en ${mes}`}</p>
            <p className={cx('mt-1 text-[40px] font-bold leading-none tracking-tight lg:text-[44px]', negativo && 'text-neg-text')}>
              {negativo && <span aria-hidden>−</span>}
              <span className="mr-1 align-top text-[0.6em] leading-[1.25]">$</span>{numero(Math.abs(balance))}
            </p>
            <p className="mt-2 text-[13px] text-muted">
              {pctGastado === null ? `Aún no registran ingresos de ${mes}` : `Gastaron el ${pctGastado} % de lo que entró`}
            </p>

            {/* Entró / Salió: bloque oscuro con botones circulares claros */}
            <div className="mt-5 grid grid-cols-2 gap-2 rounded-[28px] bg-ink p-2.5 text-on-ink">
              <EntraSale icono={ArrowDownLeft} etiqueta="Entró" valor={conSigno(real.ingresos, 'ingreso')}
                accion={puedeEditar ? { onClick: () => abrirRegistro(null, 'ingreso'), titulo: 'Registrar un ingreso' } : undefined} />
              <EntraSale icono={ArrowUpRight} etiqueta="Salió" valor={conSigno(real.egresos, 'egreso')}
                accion={puedeEditar ? { onClick: () => abrirRegistro(null, 'egreso'), titulo: 'Registrar un gasto' } : undefined} />
            </div>
          </section>

          {/* Tres cifras del plan: círculos en una sola fila */}
          <div className="mt-2 flex justify-center gap-3">
            <CirculoResumen
              icono={Calculator}
              nombre="Presupuesto"
              href="/presupuesto"
              descripcion={t.vacio ? 'El presupuesto del mes está en $ 0' : `Presupuesto del mes ${cop(fila.egresos)}, gastado ${cop(real.egresos)}`}
              valor={t.vacio ? <span className="text-accent-strong">Armar</span> : cop(fila.egresos)}
            />
            <CirculoResumen
              icono={Hourglass}
              nombre="Por gastar"
              href="/movimientos"
              descripcion={`Falta por gastar ${cop(real.pendiente)}${dias > 0 && real.pendiente > 0 ? `, ${cop(real.pendiente / dias)} por día` : ''}`}
              valor={cop(real.pendiente)}
              nota={dias > 0 && real.pendiente > 0 ? `${copCorto(real.pendiente / dias)}/día` : undefined}
            />
            <CirculoResumen
              icono={CircleAlert}
              tono={fuera ? 'neg' : undefined}
              nombre="Fuera del plan"
              href="/movimientos"
              descripcion={fuera ? `Fuera del plan ${cop(real.fueraDelPlan)}: gastos sin ítem o que pasan su tope` : 'Todo dentro del presupuesto'}
              valor={<span className={cx(fuera && 'text-neg-text')}>{fuera ? `−${cop(real.fueraDelPlan)}` : cop(0)}</span>}
            />
          </div>
        </div>

        {/* Movimientos */}
        <div className="flex flex-col gap-5 lg:col-span-7">
          <MovimientosDelMes />
        </div>
      </div>
    </>
  );
}

/** Mitad del bloque oscuro: círculo claro con la flecha, etiqueta y monto con signo.
 *  Abre la hoja de registro con el tipo ya elegido; sin permiso de edición lleva a Movimientos. */
function EntraSale({ icono: Icono, etiqueta, valor, accion }: {
  icono: LucideIcon; etiqueta: string; valor: string; accion?: { onClick: () => void; titulo: string };
}) {
  const clase = 'foco flex min-w-0 items-center gap-3 rounded-full p-1 pr-3 text-left transition hover:bg-white/10 active:scale-[0.97]';
  const contenido = (
    <>
      <span className="grid size-12 shrink-0 place-items-center rounded-full bg-surface text-ink">
        <Icono className="size-5" strokeWidth={2.2} />
      </span>
      <span className="min-w-0">
        <span className="block text-[12px] font-medium opacity-70">{etiqueta}</span>
        <span className="block truncate text-[15px] font-bold tracking-tight">{valor}</span>
      </span>
    </>
  );
  return accion
    ? <button type="button" onClick={accion.onClick} title={accion.titulo} aria-label={`${etiqueta} ${valor}. ${accion.titulo}`} className={clase}>{contenido}</button>
    : <Link href="/movimientos" className={clase}>{contenido}</Link>;
}

/** Acceso circular centrado: ícono en círculo, nombre y cifra debajo (tres en una fila). */
function CirculoResumen({ icono: Icono, nombre, valor, nota, descripcion, href, tono }: {
  icono: LucideIcon; nombre: string; valor: React.ReactNode; nota?: string; descripcion: string; href: string; tono?: 'neg';
}) {
  return (
    <Link href={href} aria-label={descripcion} title={descripcion}
      className="foco group flex w-[96px] min-w-0 flex-col items-center gap-2 rounded-2xl py-1 text-center">
      <span className={cx(
        'grid size-14 place-items-center rounded-full shadow-card transition group-hover:brightness-95 group-active:scale-[0.96]',
        tono === 'neg' ? 'bg-neg-soft text-neg-text' : 'border border-line bg-surface text-ink',
      )}>
        <Icono className="size-[22px]" strokeWidth={1.8} />
      </span>
      <span className="w-full min-w-0">
        <span className="block truncate text-[12px] font-semibold leading-tight text-ink-2">{nombre}</span>
        <span className="mt-0.5 block truncate text-[14px] font-bold tracking-tight">{valor}</span>
        {nota && <span className="block truncate text-[11px] text-muted">{nota}</span>}
      </span>
    </Link>
  );
}
