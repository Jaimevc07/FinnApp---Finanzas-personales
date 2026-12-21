'use client';
// Movimientos (docs/plans/propuestas-movimientos.html, propuesta 1 · Extracto): la tarjeta negra resume el mes
// (balance, entró / salió frente al plan y cómo cierra), "Cómo va el mes" plegado en una línea y, en la primera
// pantalla, el historial con buscador y filtros. Registrar va en el + de la barra (en negocio, los gastos aquí).
import { ArrowLeftRight, Minus, Plus } from 'lucide-react';
import { ComoVaElMes } from '@/components/como-va-mes';
import { HistorialMovimientos } from '@/components/historial';
import { useDatos } from '@/components/proveedor';
import { SelectorPeriodo } from '@/components/selector-periodo';
import { ConDatos } from '@/components/shell';
import { cx } from '@/components/ui/botones';
import { EncabezadoPantalla } from '@/components/ui/estructura';
import { AvisoMesFuera } from '@/components/aviso-mes';
import { planVsReal, recibidoPorRubro } from '@/lib/calculos';
import { etiquetaMes, mesesFueraDelPlan } from '@/lib/meses';
import { cop, copCorto, numero } from '@/lib/formato';

export default function Movimientos() {
  return (
    <ConDatos>
      <VistaMovimientos />
    </ConDatos>
  );
}

function VistaMovimientos() {
  const { estado, periodoId, fila, abrirRegistro, esNegocio, puedeEditar } = useDatos();
  const r = planVsReal(estado, periodoId, fila);
  const fuera = mesesFueraDelPlan(estado);
  // Si se cumple lo que falta del plan: entra lo que falta por recibir y sale lo que falta por gastar
  const porRecibir = [...recibidoPorRubro(estado, periodoId).values()].reduce((s, x) => s + x.pendiente, 0);
  const quedaria = r.ingresos + porRecibir - r.egresos - r.pendiente;
  const mes = fila?.periodo.etiqueta ?? etiquetaMes(periodoId);
  const balance = Math.round(r.ingresos - r.egresos);
  const salioDeLoQueEntro = r.ingresos > 0 ? r.egresos / r.ingresos : r.egresos > 0 ? 1 : 0;

  return (
    <>
      <EncabezadoPantalla centrado titulo="Movimientos" />

      {fuera.map(f => (
        <div key={f.id} className="mt-4 empty:hidden">
          <AvisoMesFuera
            mesId={f.id}
            tipo="movimientos"
            titulo={f.cantidad === 1
              ? `1 movimiento de ${etiquetaMes(f.id)} no se está contando`
              : `${f.cantidad} movimientos de ${etiquetaMes(f.id)} no se están contando`}
            texto={`${etiquetaMes(f.id)} no está en el plan (${estado.periodos[0]?.etiqueta} – ${estado.periodos.at(-1)?.etiqueta}). Agrégalo para verlos y compararlos con su presupuesto.`}
          />
        </div>
      ))}

      <div className="mt-3 grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start lg:gap-6">
        {/* Resumen del mes (en escritorio, columna fija a la izquierda) */}
        <div className="flex min-w-0 flex-col gap-3 lg:sticky lg:top-6 lg:col-span-5">
          <SelectorPeriodo />

          <section className="zona-oscura rounded-3xl p-5" aria-label={`${esNegocio ? 'Queda en' : 'Balance real de'} ${mes}`}>
            <p className="flex items-center justify-between gap-2 text-[13px] font-semibold text-muted">
              <span className="truncate">{esNegocio ? `Queda en ${mes}` : 'Balance real'} · {r.movs.length} {r.movs.length === 1 ? 'movimiento' : 'movimientos'}</span>
              <span className="grid size-[30px] shrink-0 place-items-center rounded-full bg-surface text-ink" aria-hidden><ArrowLeftRight className="size-[15px]" /></span>
            </p>
            <p className={cx('mt-1.5 truncate text-[clamp(38px,11vw,48px)] leading-[1.05] font-semibold tracking-[-0.045em]', balance < 0 ? 'text-neg-text' : 'text-ink')}>
              {balance < 0 && '−'}<span className="relative top-[0.32em] mr-[3px] align-top text-[0.42em] tracking-normal">$</span>{numero(Math.abs(balance))}
            </p>
            <span className="mt-3 block h-[5px] overflow-hidden rounded-full bg-surface-2" role="img"
              aria-label={`Salió el ${Math.round(salioDeLoQueEntro * 100)} % de lo que entró`}>
              <span className="block h-full rounded-full bg-ink transition-[width] duration-500" style={{ width: `${Math.min(1, salioDeLoQueEntro) * 100}%` }} />
            </span>
            <div className="mt-3.5 grid grid-cols-2 gap-3">
              <p className="min-w-0 text-[12px] text-muted">
                Entró
                <span className="block truncate text-[16px] font-semibold tracking-[-0.02em] text-pos-text">
                  +{copCorto(r.ingresos)}{!esNegocio && fila && <span className="text-[12px] font-medium text-muted"> / {copCorto(fila.ingresos)}</span>}
                </span>
              </p>
              <p className="min-w-0 text-[12px] text-muted">
                Salió
                <span className="block truncate text-[16px] font-semibold tracking-[-0.02em] text-neg-text">
                  −{copCorto(r.egresos)}{!esNegocio && fila && <span className="text-[12px] font-medium text-muted"> / {copCorto(fila.egresos)}</span>}
                </span>
              </p>
            </div>
            {!esNegocio && fila && (
              <div className="mt-3.5 border-t border-line pt-3 text-[12px] text-muted"
                aria-label={`Si siguen el plan, al cierre de ${mes} les ${quedaria < 0 ? 'faltarían' : 'quedarían'} ${numero(Math.abs(quedaria))} pesos`}>
                <p>
                  Al cierre, si siguen el plan:{' '}
                  <b className={cx('font-bold', Math.round(quedaria) < 0 ? 'text-neg-text' : 'text-ink')}>
                    les {Math.round(quedaria) < 0 ? 'faltarían' : 'quedan'} {copCorto(Math.abs(quedaria))}
                  </b>
                </p>
                {(porRecibir > 0 || r.pendiente > 0) && (
                  <p className="mt-0.5" title={`Faltan por recibir ${cop(porRecibir)} y por gastar ${cop(r.pendiente)}`}>
                    Falta por recibir <span className="font-semibold text-pos-text">+{copCorto(porRecibir)}</span> · por gastar <span className="font-semibold text-neg-text">−{copCorto(r.pendiente)}</span>
                  </p>
                )}
              </div>
            )}
          </section>

          {/* Negocio: el + de la barra toma pedidos, así que los gastos y otros ingresos se registran aquí */}
          {esNegocio && puedeEditar && (
            <>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={() => abrirRegistro(null, 'egreso')}
                  className="foco inline-flex h-11 items-center justify-center gap-1.5 rounded-full bg-ink text-[13px] font-bold text-on-ink transition active:scale-[0.97]">
                  <Minus className="size-4" strokeWidth={2.4} /> Gasto
                </button>
                <button type="button" onClick={() => abrirRegistro(null, 'ingreso')}
                  className="foco inline-flex h-11 items-center justify-center gap-1.5 rounded-full bg-surface text-[13px] font-bold text-ink shadow-card transition hover:bg-surface-2 active:scale-[0.97]">
                  <Plus className="size-4" strokeWidth={2.4} /> Otro ingreso
                </button>
              </div>
              <p className="px-1 text-[12px] text-muted">Las ventas entran solas al cobrar los pedidos: un ingreso por día y por medio de pago.</p>
            </>
          )}

          {!esNegocio && <ComoVaElMes r={r} mes={mes} plegadoPorDefecto />}
        </div>

        <div className="min-w-0 lg:col-span-7">
          <HistorialMovimientos movs={r.movs} />
        </div>
      </div>
    </>
  );
}
