'use client';
// "Cómo va el mes" en columnas, una por categoría: la columna clara es lo presupuestado, la negra lo gastado
// dentro del plan y la roja lo que se pasó (o lo gastado sin ítem). Al tocar una columna se ve su detalle.
import { useState } from 'react';
import { DetalleCategoria, EstadoCategoria, Leyenda } from './plan-vs-real';
import { useDatos } from './proveedor';
import { cx } from './ui/botones';
import { Tarjeta } from './ui/estructura';
import type { planVsReal, PlanVsReal } from '@/lib/calculos';
import { cop, copCorto } from '@/lib/formato';
import { iconoDe } from '@/lib/iconos';

type Resultado = ReturnType<typeof planVsReal>;

const ALTO = 180;

/** Paso "redondo" para las líneas de la grilla (1, 2, 2,5 o 5 × 10ⁿ). */
function pasoLimpio(rango: number, divisiones: number) {
  const bruto = rango / divisiones;
  const mag = 10 ** Math.floor(Math.log10(bruto || 1));
  const n = bruto / mag;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * mag;
}

const clave = (f: PlanVsReal) => String(f.id ?? f.nombre);
const montoEje = (t: number) => (t === 0 ? '0' : copCorto(t).replace(/\s(mil)$/, 'k'));

export function ComoVaElMes({ r, mes }: { r: Resultado; mes: string }) {
  const { estado } = useDatos();
  const [elegida, setElegida] = useState<string | null>(null);
  // Las categorías más grandes primero; arranca elegida la que más se pasó (o la que más lleva gastado)
  const filas = [...r.filas].sort((a, b) => Math.max(b.plan, b.real) - Math.max(a.plan, a.real));
  const inicial = [...filas].sort((a, b) => b.fueraDelPlan - a.fueraDelPlan || b.real - a.real)[0];
  const sel = filas.find(f => clave(f) === elegida) ?? inicial;
  const gastado = r.enPlan + r.fueraDelPlan;
  const pasado = Math.round(r.fueraDelPlan) > 0;

  const max = Math.max(1, ...filas.map(f => Math.max(f.plan, f.real)));
  const paso = pasoLimpio(max, 4);
  const techo = Math.ceil(max / paso) * paso;
  const ticks = Array.from({ length: Math.round(techo / paso) + 1 }, (_, i) => i * paso);
  const pct = (v: number) => `${(Math.max(0, v) / techo) * 100}%`;

  return (
    <Tarjeta titulo={`Cómo va ${mes}`} subtitulo="Lo gastado frente al presupuesto de cada categoría. Toca una columna para ver sus ítems">
      {filas.length === 0 ? (
        <p className="text-[13px] text-muted">Sin presupuesto ni movimientos este mes.</p>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-2">
            <Leyenda color="bg-ink" etiqueta="Gastado" valor={cop(gastado)} />
            <Leyenda color="bg-surface-3" etiqueta="Presupuesto" valor={cop(r.plan)} />
            <Leyenda color="bg-neg" etiqueta="De más" valor={pasado ? `−${cop(r.fueraDelPlan)}` : cop(0)} tono={pasado ? 'neg' : undefined} />
          </div>
          <p className="mt-2 text-[12px] text-muted">
            {r.pendiente > 0
              ? <>Faltan <b className="font-semibold text-ink-2">{cop(r.pendiente)}</b> por gastar del plan · cerraría en <b className={cx('font-semibold', pasado ? 'text-neg-text' : 'text-ink-2')}>{cop(r.cierre)}</b></>
              : <>Ya se gastó todo lo del plan{pasado ? <> y <b className="font-semibold text-neg-text">{cop(r.fueraDelPlan)} de más</b></> : ''}</>}
          </p>

          {/* Montos del eje a la izquierda; las columnas se desplazan de lado si no caben */}
          <div className="mt-4 flex gap-2">
            <div className="relative w-10 shrink-0" style={{ height: ALTO }} aria-hidden>
              {ticks.map(t => (
                <span key={t} className="absolute right-0 translate-y-1/2 text-[10px] leading-none text-muted tabular-nums" style={{ bottom: pct(t) }}>
                  {montoEje(t)}
                </span>
              ))}
            </div>
            <div className="min-w-0 flex-1 overflow-x-auto overscroll-x-contain pt-1">
              <div className="relative" style={{ minWidth: filas.length * 44 }}>
                <div className="pointer-events-none absolute inset-x-0 top-0" style={{ height: ALTO }} aria-hidden>
                  {ticks.map(t => (
                    <span key={t} className={cx('absolute inset-x-0 h-px', t === 0 ? 'bg-muted/50' : 'bg-line')} style={{ bottom: pct(t) }} />
                  ))}
                </div>
                <div className="relative flex" role="group" aria-label={`Categorías de ${mes}`}>
                  {filas.map(f => {
                    const activa = !!sel && clave(f) === clave(sel);
                    const Icono = iconoDe(f.nombre, estado.categorias);
                    const tope = Math.max(f.plan, f.real, 1);
                    const dentro = Math.min(f.real, f.plan);
                    const demas = f.real - dentro;
                    return (
                      <button key={clave(f)} type="button" aria-pressed={activa} onClick={() => setElegida(clave(f))}
                        aria-label={`${f.nombre}: gastado ${cop(f.real)} de ${cop(f.plan)}${f.fueraDelPlan > 0 ? `, ${cop(f.fueraDelPlan)} de más` : ''}`}
                        className="foco group flex min-w-11 flex-1 flex-col items-center rounded-xl">
                        <span className={cx('relative flex w-full justify-center rounded-t-xl transition', activa ? 'bg-accent-soft/70' : 'group-hover:bg-surface-2/60')}
                          style={{ height: ALTO }}>
                          {/* Presupuesto (claro) con lo gastado adentro y lo de más encima */}
                          <span className="absolute bottom-0 w-[min(24px,60%)]" style={{ height: pct(tope) }}>
                            {f.plan > 0 && <span className="absolute inset-x-0 bottom-0 rounded-t-[4px] bg-surface-3" style={{ height: `${(f.plan / tope) * 100}%` }} />}
                            <span className="absolute inset-x-0 bottom-0 flex flex-col justify-end" style={{ height: '100%' }}>
                              {demas > 0 && <span className="w-full rounded-t-[4px] bg-neg" style={{ height: `${(demas / tope) * 100}%` }} />}
                              {dentro > 0 && <span className={cx('w-full bg-ink', demas > 0 ? '' : 'rounded-t-[4px]')} style={{ height: `${(dentro / tope) * 100}%` }} />}
                            </span>
                          </span>
                        </span>
                        <span className={cx('mt-1.5 grid size-8 place-items-center rounded-xl transition', activa ? 'bg-accent-soft text-accent-strong ring-2 ring-accent' : 'bg-surface-2 text-ink-2')}>
                          <Icono className="size-4" aria-hidden />
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {sel && (
            <div className="mt-4 rounded-2xl bg-surface-2 p-3" aria-live="polite">
              <p className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 truncate text-[14px] font-semibold">{sel.nombre}</span>
                <span className="shrink-0 text-[13px] tabular-nums"><b className="font-semibold">{cop(sel.real)}</b> <span className="text-muted">de {cop(sel.plan)}</span></span>
              </p>
              <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-muted">
                <EstadoCategoria f={sel} corto />
                {sel.plan > 0 && sel.pendiente > 0 && <span>Faltan <b className="font-semibold text-ink-2">{cop(sel.pendiente)}</b> por gastar</span>}
                {sel.fueraDelPlan > 0 && <span className="font-semibold text-neg-text">−{cop(sel.fueraDelPlan)} de más</span>}
              </p>
              <DetalleCategoria f={sel} mes={mes} className="mt-3 mb-0 border-0 bg-surface" />
            </div>
          )}

          <table className="sr-only">
            <caption>Gastado frente a presupuesto por categoría en {mes}</caption>
            <thead><tr><th scope="col">Categoría</th><th scope="col">Gastado</th><th scope="col">Presupuesto</th></tr></thead>
            <tbody>
              {filas.map(f => <tr key={clave(f)}><th scope="row">{f.nombre}</th><td>{cop(f.real)}</td><td>{cop(f.plan)}</td></tr>)}
            </tbody>
          </table>
        </>
      )}
    </Tarjeta>
  );
}
