'use client';
// "Cómo va el mes" en columnas, una por categoría: la columna clara es lo presupuestado, la negra lo gastado
// dentro del plan y la roja lo que se pasó (o lo gastado sin ítem). Al tocar una columna se ve su detalle.
// En el celular angosto son filas con barras horizontales; desde sm, columnas (más altas y con nombre en escritorio).
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { DetalleCategoria, EstadoCategoria, Leyenda } from './plan-vs-real';
import { useDatos } from './proveedor';
import { cx } from './ui/botones';
import { Tarjeta } from './ui/estructura';
import type { planVsReal, PlanVsReal } from '@/lib/calculos';
import { cop, copCorto } from '@/lib/formato';
import { iconoDe } from '@/lib/iconos';
import { colorCategoria } from '@/lib/colores';

type Resultado = ReturnType<typeof planVsReal>;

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

  // Carril de columnas: qué tanto queda por ver a cada lado (para desvanecer el borde y mostrar la flecha)
  const carril = useRef<HTMLDivElement>(null);
  const [bordes, setBordes] = useState({ izq: false, der: false });
  const medir = useCallback(() => {
    const el = carril.current;
    if (!el) return;
    const izq = el.scrollLeft > 4;
    const der = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    setBordes(b => (b.izq === izq && b.der === der ? b : { izq, der }));
  }, []);
  useEffect(() => {
    const el = carril.current;
    if (!el) return;
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, [medir, filas.length]);
  const desplazar = (dir: number) => carril.current?.scrollBy({ left: dir * carril.current.clientWidth * 0.7, behavior: 'smooth' });
  const mascara = `linear-gradient(to right, ${bordes.izq ? 'transparent' : 'black'} 0, black 40px, black calc(100% - 40px), ${bordes.der ? 'transparent' : 'black'} 100%)`;

  return (
    <Tarjeta titulo={`Cómo va ${mes}`} subtitulo="Lo gastado frente al presupuesto de cada categoría. Toca una para ver sus ítems">
      {filas.length === 0 ? (
        <p className="text-[13px] text-muted">Sin presupuesto ni movimientos este mes.</p>
      ) : (
        <>
          {/* En móvil los tres montos completos no caben en tres columnas: cada uno toma su ancho y bajan de línea si hace falta */}
          <div className="flex flex-wrap gap-x-5 gap-y-2 sm:grid sm:grid-cols-3 sm:gap-2 [&>*]:shrink-0 sm:[&>*]:shrink">
            <Leyenda color="bg-ink" etiqueta="Gastado" valor={cop(gastado)} />
            <Leyenda color="bg-surface-3" etiqueta="Presupuesto" valor={cop(r.plan)} />
            <Leyenda color="bg-neg" etiqueta="De más" valor={pasado ? `−${cop(r.fueraDelPlan)}` : cop(0)} tono={pasado ? 'neg' : undefined} />
          </div>
          <p className="mt-2 text-[12px] text-muted">
            {r.pendiente > 0
              ? <>Faltan <b className="font-semibold text-ink-2">{cop(r.pendiente)}</b> por gastar del plan · cerraría en <b className={cx('font-semibold', pasado ? 'text-neg-text' : 'text-ink-2')}>{cop(r.cierre)}</b></>
              : <>Ya se gastó todo lo del plan{pasado ? <> y <b className="font-semibold text-neg-text">{cop(r.fueraDelPlan)} de más</b></> : ''}</>}
          </p>

          {/* Móvil: una fila por categoría con barra horizontal, para que nada se desplace de lado */}
          <ul className="mt-4 flex flex-col gap-1 sm:hidden" role="group" aria-label={`Categorías de ${mes}`}>
            {filas.map(f => {
              const activa = !!sel && clave(f) === clave(sel);
              const Icono = iconoDe(f.nombre, estado.categorias);
              const dentro = Math.min(f.real, f.plan);
              const demas = f.real - dentro;
              return (
                <li key={clave(f)}>
                  <button type="button" aria-pressed={activa} onClick={() => setElegida(clave(f))}
                    aria-label={`${f.nombre}: gastado ${cop(f.real)} de ${cop(f.plan)}${f.fueraDelPlan > 0 ? `, ${cop(f.fueraDelPlan)} de más` : ''}`}
                    className={cx('foco flex min-h-11 w-full items-center gap-2.5 rounded-2xl px-2 py-2 text-left transition', activa ? 'bg-accent-soft/70' : 'hover:bg-surface-2/60')}>
                    <span data-cat={activa ? undefined : colorCategoria(f.nombre, estado.categorias)} className={cx('grid size-8 shrink-0 place-items-center rounded-xl transition', activa ? 'bg-accent-soft text-accent-strong ring-2 ring-accent' : 'bg-surface-2 text-ink-2')}>
                      <Icono className="size-4" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2 text-[12px]">
                        <span className="min-w-0 truncate font-semibold text-ink">{f.nombre}</span>
                        <span className={cx('shrink-0 tabular-nums', demas > 0 ? 'font-semibold text-neg-text' : 'text-muted')}>
                          {copCorto(f.real)} <span className="font-normal text-muted">/ {copCorto(f.plan)}</span>
                        </span>
                      </span>
                      <span className="relative mt-1.5 block h-2 w-full overflow-hidden rounded-full bg-surface-2" aria-hidden>
                        {f.plan > 0 && <span className="absolute inset-y-0 left-0 rounded-full bg-surface-3" style={{ width: pct(f.plan) }} />}
                        {dentro > 0 && <span className="absolute inset-y-0 left-0 rounded-full bg-ink" style={{ width: pct(dentro) }} />}
                        {demas > 0 && <span className="absolute inset-y-0 rounded-r-full bg-neg" style={{ left: pct(dentro), width: pct(demas) }} />}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          {/* Desde sm: columnas con los montos del eje a la izquierda. Si no caben, se desplazan de lado
              sin barra de scroll: los bordes se desvanecen y aparecen flechas */}
          <div className="mt-5 hidden gap-2 [--alto:200px] sm:flex lg:gap-3 lg:[--alto:280px]">
            <div className="relative mt-6 h-[var(--alto)] w-10 shrink-0 lg:w-12" aria-hidden>
              {ticks.map(t => (
                <span key={t} className="absolute right-0 translate-y-1/2 text-[10px] leading-none text-muted tabular-nums lg:text-[11px]" style={{ bottom: pct(t) }}>
                  {montoEje(t)}
                </span>
              ))}
            </div>
            <div className="relative min-w-0 flex-1">
              <div ref={carril} onScroll={medir}
                className="sin-barra overflow-x-auto overscroll-x-contain scroll-smooth pt-6"
                style={{ maskImage: mascara, WebkitMaskImage: mascara }}>
                <div className="relative" style={{ minWidth: filas.length * 52 }}>
                  <div className="pointer-events-none absolute inset-x-0 top-0 h-[var(--alto)]" aria-hidden>
                    {ticks.map(t => (
                      <span key={t} className={cx('absolute inset-x-0 h-px', t === 0 ? 'bg-muted/50' : 'bg-line')} style={{ bottom: pct(t) }} />
                    ))}
                  </div>
                  <div className="relative flex" role="group" aria-label={`Categorías de ${mes} en columnas`}>
                    {filas.map(f => {
                      const activa = !!sel && clave(f) === clave(sel);
                      const Icono = iconoDe(f.nombre, estado.categorias);
                      const tope = Math.max(f.plan, f.real, 1);
                      const dentro = Math.min(f.real, f.plan);
                      const demas = f.real - dentro;
                      return (
                        <button key={clave(f)} type="button" aria-pressed={activa} onClick={() => setElegida(clave(f))}
                          aria-label={`${f.nombre}: gastado ${cop(f.real)} de ${cop(f.plan)}${f.fueraDelPlan > 0 ? `, ${cop(f.fueraDelPlan)} de más` : ''}`}
                          className="foco group flex min-w-[52px] flex-1 flex-col items-center rounded-2xl lg:min-w-[72px]">
                          <span className={cx('relative flex h-[var(--alto)] w-full justify-center rounded-t-2xl transition-colors duration-300',
                            activa && 'bg-[linear-gradient(to_top,color-mix(in_srgb,var(--accent)_16%,transparent),transparent)]')}>
                            {/* Valor de la columna elegida, encima de la barra */}
                            {activa && (
                              <span className="absolute z-10 -translate-y-1.5 rounded-full bg-ink px-2 py-0.5 text-[10px] font-bold whitespace-nowrap text-on-ink tabular-nums lg:text-[11px]"
                                style={{ bottom: pct(tope) }}>
                                {copCorto(f.real)}
                              </span>
                            )}
                            {/* Presupuesto (claro) con lo gastado adentro y lo de más encima */}
                            <span className={cx('absolute bottom-0 w-[min(24px,60%)] transition-opacity duration-200 lg:w-[min(32px,55%)]', !activa && 'opacity-80 group-hover:opacity-100')}
                              style={{ height: pct(tope) }}>
                              {f.plan > 0 && <span className="absolute inset-x-0 bottom-0 rounded-t-[5px] bg-surface-3" style={{ height: `${(f.plan / tope) * 100}%` }} />}
                              <span className="absolute inset-x-0 bottom-0 flex h-full flex-col justify-end">
                                {demas > 0 && <span className="w-full rounded-t-[5px] bg-neg" style={{ height: `${(demas / tope) * 100}%` }} />}
                                {dentro > 0 && <span className={cx('w-full bg-ink', demas > 0 ? '' : 'rounded-t-[5px]')} style={{ height: `${(dentro / tope) * 100}%` }} />}
                              </span>
                            </span>
                          </span>
                          <span data-cat={activa ? undefined : colorCategoria(f.nombre, estado.categorias)}
                            className={cx('mt-2 grid size-9 place-items-center rounded-xl transition duration-200 lg:size-10',
                              activa ? 'bg-accent-soft text-accent-strong ring-2 ring-accent' : 'bg-surface-2 text-ink-2 group-hover:scale-105')}>
                            <Icono className="size-4 lg:size-[18px]" aria-hidden />
                          </span>
                          {/* En escritorio, el nombre debajo del ícono */}
                          <span className={cx('mt-1.5 hidden w-full truncate px-1 text-center text-[11px] lg:block', activa ? 'font-semibold text-ink' : 'text-muted')}>
                            {f.nombre}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
              {/* Flechas: solo cuando hay más columnas hacia ese lado */}
              {(['izq', 'der'] as const).map(lado => {
                const visible = lado === 'izq' ? bordes.izq : bordes.der;
                const Flecha = lado === 'izq' ? ChevronLeft : ChevronRight;
                return (
                  <button key={lado} type="button" onClick={() => desplazar(lado === 'izq' ? -1 : 1)} tabIndex={visible ? 0 : -1}
                    aria-label={lado === 'izq' ? 'Ver categorías anteriores' : 'Ver más categorías'} aria-hidden={!visible}
                    className={cx('foco absolute top-[calc(var(--alto)/2+24px)] grid size-10 -translate-y-1/2 place-items-center rounded-full border border-line bg-surface text-ink shadow-card transition duration-200 hover:scale-105',
                      lado === 'izq' ? '-left-2' : '-right-2', visible ? 'opacity-100' : 'pointer-events-none opacity-0')}>
                    <Flecha className="size-5" />
                  </button>
                );
              })}
            </div>
          </div>

          {sel && (
            <div className="mt-4 rounded-2xl bg-surface-2 p-3" aria-live="polite">
              <p className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                <span className="min-w-0 text-[14px] font-semibold [overflow-wrap:anywhere]">{sel.nombre}</span>
                <span className="text-[13px] whitespace-nowrap tabular-nums"><b className="font-semibold">{cop(sel.real)}</b> <span className="text-muted">de {cop(sel.plan)}</span></span>
              </p>
              <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-muted">
                <EstadoCategoria f={sel} corto />
                {sel.plan > 0 && sel.pendiente > 0 && <span>Faltan <b className="font-semibold text-ink-2">{cop(sel.pendiente)}</b> por gastar</span>}
                {sel.fueraDelPlan > 0 && <span className="font-semibold text-neg-text">−{cop(sel.fueraDelPlan)} de más</span>}
              </p>
              <DetalleCategoria f={sel} mes={mes} className="mt-3 mb-0 border-0 bg-surface" />
            </div>
          )}

          {/* sr-only va en un div: una <table> ignora width:1px y overflow, y su ancho real ensanchaba la página en móvil */}
          <div className="sr-only">
            <table>
              <caption>Gastado frente a presupuesto por categoría en {mes}</caption>
              <thead><tr><th scope="col">Categoría</th><th scope="col">Gastado</th><th scope="col">Presupuesto</th></tr></thead>
              <tbody>
                {filas.map(f => <tr key={clave(f)}><th scope="row">{f.nombre}</th><td>{cop(f.real)}</td><td>{cop(f.plan)}</td></tr>)}
              </tbody>
            </table>
          </div>
        </>
      )}
    </Tarjeta>
  );
}
