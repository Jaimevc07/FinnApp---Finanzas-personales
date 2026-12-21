'use client';
// "Cómo va el mes" (propuesta A · Medidor): un anillo con el % del presupuesto gastado, lo que queda y cuánto se puede
// gastar por día; tres cajas (Gastado · Presupuesto · De más) y las categorías de la más grande a la más pequeña con
// su barra (negra si va bien, ámbar cerca del tope, roja si se pasó). Tocar una categoría abre su detalle debajo.
// Se puede plegar: queda una línea de resumen, y el dispositivo lo recuerda.
import { ChevronDown } from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { DetalleCategoria, EstadoCategoria } from './plan-vs-real';
import { useDatos } from './proveedor';
import { cx } from './ui/botones';
import type { planVsReal, PlanVsReal } from '@/lib/calculos';
import { cop, copCorto, hoyISO } from '@/lib/formato';
import { iconoDe } from '@/lib/iconos';
import { colorCategoria } from '@/lib/colores';

type Resultado = ReturnType<typeof planVsReal>;

const clave = (f: PlanVsReal) => String(f.id ?? f.nombre);
const CLAVE_PLEGADO = 'fh-como-va-plegado';

type Estado = 'ok' | 'ojo' | 'mal';
const estadoDe = (f: PlanVsReal): Estado =>
  f.real > f.plan || Math.round(f.fueraDelPlan) > 0 ? 'mal' : f.plan > 0 && f.real / f.plan >= 0.85 && f.real < f.plan ? 'ojo' : 'ok';
const BARRA: Record<Estado, string> = { ok: 'bg-ink', ojo: 'bg-warn', mal: 'bg-neg' };

export function ComoVaElMes({ r, mes, plegadoPorDefecto }: { r: Resultado; mes: string; /** Sin preferencia guardada, empieza plegado (Movimientos) */ plegadoPorDefecto?: boolean }) {
  const { estado, periodoId } = useDatos();
  const id = useId();
  const [plegado, setPlegado] = useState(!!plegadoPorDefecto);
  useEffect(() => {
    try { const v = localStorage.getItem(CLAVE_PLEGADO); if (v !== null) setPlegado(v === '1'); } catch { /* */ }
  }, []);
  const alternar = () => setPlegado(p => {
    try { localStorage.setItem(CLAVE_PLEGADO, p ? '0' : '1'); } catch { /* */ }
    return !p;
  });
  const [abierta, setAbierta] = useState<string | null>(null);

  const filas = [...r.filas].sort((a, b) => Math.max(b.plan, b.real) - Math.max(a.plan, a.real));
  const gastado = r.enPlan + r.fueraDelPlan;
  const demas = Math.round(r.fueraDelPlan);
  const pct = r.plan > 0 ? gastado / r.plan : 0;
  const hoy = hoyISO();
  const enCurso = hoy.startsWith(periodoId);
  const [a, m] = periodoId.split('-').map(Number);
  const dias = enCurso ? new Date(a, m, 0).getDate() - Number(hoy.slice(8, 10)) + 1 : 0;
  // Anillo: 40 de radio en una caja de 100
  const C = 2 * Math.PI * 40;
  const resumen = `${Math.round(pct * 100)} % gastado · quedan ${copCorto(r.pendiente)}${demas > 0 ? ` · −${copCorto(demas)} de más` : ''}`;

  return (
    <section className="rounded-3xl bg-surface p-3 shadow-card sm:p-5 lg:p-6" aria-label={`Cómo va ${mes}`}>
      <button type="button" onClick={alternar} aria-expanded={!plegado} aria-controls={id}
        className="foco flex w-full items-center gap-3 rounded-2xl px-1 py-1 text-left">
        {/* Plegado: anillo pequeño con el % gastado */}
        {plegado && filas.length > 0 && (
          <span className="relative grid size-10 shrink-0 place-items-center" aria-hidden>
            <svg viewBox="0 0 100 100" className="absolute inset-0 size-10 -rotate-90">
              <circle cx="50" cy="50" r="40" fill="none" strokeWidth="12" className="stroke-surface-2" />
              <circle cx="50" cy="50" r="40" fill="none" strokeWidth="12" strokeLinecap="round" className={demas > 0 ? 'stroke-neg' : 'stroke-ink'}
                strokeDasharray={C} strokeDashoffset={C * (1 - Math.min(1, pct))} />
            </svg>
            <span className="text-[9.5px] font-extrabold tabular-nums">{Math.round(pct * 100)}%</span>
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span className="block text-[17px] font-extrabold tracking-tight">Cómo va {mes}</span>
          <span className="block truncate text-[12px] text-muted">{filas.length ? resumen : 'Sin presupuesto ni movimientos este mes'}</span>
        </span>
        <span className={cx('grid size-9 shrink-0 place-items-center rounded-full bg-panel shadow-card transition-transform duration-300', plegado && '-rotate-90')} aria-hidden>
          <ChevronDown className="size-[18px]" />
        </span>
        <span className="sr-only">{plegado ? 'Mostrar' : 'Ocultar'}</span>
      </button>

      {/* Se pliega con una transición de alto (grid 1fr ↔ 0fr) */}
      <div id={id} className={cx('grid transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none', plegado ? 'grid-rows-[0fr]' : 'grid-rows-[1fr]')} inert={plegado}>
        <div className="min-h-0 overflow-hidden">
          {filas.length > 0 && (
            <>
              {/* Medidor */}
              <div className="mt-3 flex items-center gap-4 rounded-[18px] bg-panel p-4 shadow-card">
                <div className="relative size-24 shrink-0" role="img" aria-label={`${Math.round(pct * 100)} % del presupuesto gastado`}>
                  <svg viewBox="0 0 100 100" className="size-24 -rotate-90" aria-hidden>
                    <circle cx="50" cy="50" r="40" fill="none" strokeWidth="10" className="stroke-surface-2" />
                    <circle cx="50" cy="50" r="40" fill="none" strokeWidth="10" strokeLinecap="round"
                      className={cx('transition-[stroke-dashoffset] duration-700 ease-out', demas > 0 ? 'stroke-neg' : 'stroke-ink')}
                      strokeDasharray={C} strokeDashoffset={C * (1 - Math.min(1, pct))} />
                  </svg>
                  <span className="absolute inset-0 grid place-items-center text-[18px] font-extrabold tabular-nums">{Math.round(pct * 100)}%</span>
                </div>
                <div className="min-w-0">
                  <p className="text-[12px] text-muted">{r.pendiente > 0 ? 'Les quedan del plan' : 'Ya se usó todo el plan'}</p>
                  <p className="truncate text-[24px] leading-tight font-semibold tracking-[-0.03em]">{cop(r.pendiente)}</p>
                  <p className="text-[12px] text-muted">
                    {enCurso && r.pendiente > 0
                      ? <>para {dias} {dias === 1 ? 'día' : 'días'} · <b className="font-bold text-ink">{copCorto(r.pendiente / dias)}/día</b></>
                      : <>cerraría en <b className={cx('font-bold', demas > 0 ? 'text-neg-text' : 'text-ink')}>{cop(r.cierre)}</b></>}
                  </p>
                </div>
              </div>

              {/* Gastado · Presupuesto · De más */}
              <div className="mt-2 grid grid-cols-3 gap-1.5">
                {([['Gastado', copCorto(gastado), ''], ['Presupuesto', copCorto(r.plan), ''], ['De más', demas > 0 ? `−${copCorto(demas)}` : '$0', demas > 0 ? 'text-neg-text' : '']] as const).map(([t, v, c]) => (
                  <div key={t} className="min-w-0 rounded-[14px] bg-panel px-2.5 py-2 shadow-card">
                    <p className="text-[11px] font-semibold text-muted">{t}</p>
                    <p className={cx('truncate text-[14px] font-extrabold tabular-nums', c)}>{v}</p>
                  </div>
                ))}
              </div>

              {/* Categorías */}
              <ul className="mt-2 rounded-[18px] bg-panel px-2.5 shadow-card" aria-label={`Categorías de ${mes}`}>
                {filas.map(f => {
                  const k = clave(f);
                  const activa = abierta === k;
                  const est = estadoDe(f);
                  const Icono = iconoDe(f.nombre, estado.categorias);
                  const ancho = f.plan > 0 ? Math.min(1, f.real / f.plan) : f.real > 0 ? 1 : 0;
                  return (
                    <li key={k} className="border-t border-line first:border-t-0">
                      <button type="button" aria-expanded={activa} aria-controls={`cvm-${k}`} onClick={() => setAbierta(activa ? null : k)}
                        aria-label={`${f.nombre}: gastado ${cop(f.real)} de ${cop(f.plan)}${f.fueraDelPlan > 0 ? `, ${cop(f.fueraDelPlan)} de más` : est === 'ojo' ? ', cerca del tope' : ''}`}
                        className="foco -mx-1 flex w-[calc(100%+0.5rem)] items-center gap-3 rounded-xl px-1 py-2.5 text-left transition hover:bg-surface">
                        <span data-cat={colorCategoria(f.nombre, estado.categorias)} className="grid size-9 shrink-0 place-items-center rounded-xl">
                          <Icono className="size-[17px]" aria-hidden />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-baseline justify-between gap-2 text-[13px]">
                            <span className="min-w-0 truncate font-bold">{f.nombre}</span>
                            <span className={cx('shrink-0 text-[12px] tabular-nums', est === 'mal' ? 'font-bold text-neg-text' : 'text-muted')}>
                              {copCorto(f.real)} <span className="font-normal text-muted">/ {copCorto(f.plan)}</span>
                            </span>
                          </span>
                          <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-surface-2" aria-hidden>
                            <span className={cx('block h-full rounded-full transition-[width] duration-500', BARRA[est])} style={{ width: `${ancho * 100}%` }} />
                          </span>
                        </span>
                        <ChevronDown className={cx('size-4 shrink-0 text-muted transition-transform', activa && 'rotate-180')} aria-hidden />
                      </button>
                      {/* El detalle se despliega justo debajo de la categoría */}
                      {activa && (
                        <div id={`cvm-${k}`} className="animate-[desplegar_220ms_ease-out] pb-3 motion-reduce:animate-none">
                          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 px-1 text-[12px] text-muted">
                            <EstadoCategoria f={f} corto />
                            {est === 'ojo' && <span className="font-semibold text-warn-text">Cerca del tope</span>}
                            {f.plan > 0 && f.pendiente > 0 && <span>Faltan <b className="font-semibold text-ink-2">{cop(f.pendiente)}</b></span>}
                            {f.fueraDelPlan > 0 && <span className="font-semibold text-neg-text">−{cop(f.fueraDelPlan)} de más</span>}
                          </p>
                          <DetalleCategoria f={f} mes={mes} className="mt-2 mb-0 border-0 bg-surface" />
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
