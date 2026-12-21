'use client';
// Carrusel de Inicio: tarjetas que se deslizan con lo importante del mes. La primera (Les queda) es negra; las demás
// (Por gastar, Deudas, Metas) son grises claras. Arriba, el mes en pastilla y en qué tarjeta va ("Saldo · 1 de 4");
// abajo, puntos y 4 acciones que cambian según la tarjeta que se ve.
import {
  ArrowDownLeft, CalendarDays, Calculator, CreditCard, History, Minus, Plus, ShoppingCart, Target, Wallet, type LucideIcon,
} from 'lucide-react';
import Link from 'next/link';
import { useRef, useState, type ReactNode } from 'react';
import { useDatos } from './proveedor';
import { SelectorPeriodo } from './selector-periodo';
import { cx } from './ui/botones';
import { calcularMetas, planDeudas, planVsReal } from '@/lib/calculos';
import { cop, copCorto, hoyISO, numero } from '@/lib/formato';
import { mesActual } from '@/lib/meses';
import { pagosDelMes } from '@/lib/pagos';

type Accion = { icono: LucideIcon; etiqueta: string; onClick?: () => void; href?: string; edita?: boolean };
type Tarjeta = {
  clave: string; nombre: string; oscura?: boolean; titulo: string; icono: LucideIcon;
  valor: number; negativo?: boolean; barra: number; pieIzq: ReactNode; pieDer?: ReactNode; etiqueta: string; acciones: Accion[];
};

export function CarruselInicio({ onCalendario, onNuevaMeta }: { onCalendario: () => void; onNuevaMeta: () => void }) {
  const { estado, fila, filas, periodoId, abrirRegistro, puedeEditar } = useDatos();
  const carril = useRef<HTMLDivElement>(null);
  const [activa, setActiva] = useState(0);
  if (!fila) return null;

  const real = planVsReal(estado, periodoId, fila);
  const mes = fila.periodo.etiqueta;
  const mesLargo = new Date(Number(periodoId.slice(0, 4)), Number(periodoId.slice(5, 7)) - 1, 1).toLocaleString('es-CO', { month: 'long' });
  const hoy = hoyISO();
  const enCurso = hoy.startsWith(periodoId);
  const [a, m] = periodoId.split('-').map(Number);
  const dias = enCurso ? new Date(a, m, 0).getDate() - Number(hoy.slice(8, 10)) + 1 : 0;
  const balance = real.ingresos - real.egresos;
  const pctGastado = real.ingresos > 0 ? Math.round((real.egresos / real.ingresos) * 100) : null;
  const registro = (tipo: 'ingreso' | 'egreso') => () => abrirRegistro(null, tipo);

  const tarjetas: Tarjeta[] = [{
    clave: 'saldo', nombre: 'Saldo', oscura: true, icono: Wallet,
    titulo: balance < 0 ? `Falta en ${mesLargo}` : `Les queda en ${mesLargo}`,
    valor: balance, negativo: Math.round(balance) < 0, barra: real.ingresos > 0 ? real.egresos / real.ingresos : 0,
    pieIzq: pctGastado === null ? `Aún no registran ingresos de ${mes}` : `Gastaron el ${pctGastado} %`,
    pieDer: <><span className="text-pos-text">+{copCorto(real.ingresos)}</span> · <span className="text-neg-text">−{copCorto(real.egresos)}</span></>,
    etiqueta: `${mes}: entró ${numero(real.ingresos)} pesos y salió ${numero(real.egresos)}`,
    acciones: [
      { icono: Plus, etiqueta: 'Ingreso', onClick: registro('ingreso'), edita: true },
      { icono: Minus, etiqueta: 'Gasto', onClick: registro('egreso'), edita: true },
      { icono: History, etiqueta: 'Historial', href: '/movimientos' },
      { icono: ShoppingCart, etiqueta: 'Listas', href: '/listas' },
    ],
  }];

  if (real.plan > 0) tarjetas.push({
    clave: 'porgastar', nombre: 'Por gastar', icono: Calculator, titulo: 'Por gastar del plan',
    valor: real.pendiente, barra: real.enPlan / real.plan,
    pieIzq: dias > 0 ? `Quedan ${dias} ${dias === 1 ? 'día' : 'días'}` : `De ${copCorto(real.plan)} del plan`,
    pieDer: dias > 0 && real.pendiente > 0 ? <><b className="font-bold text-ink">{copCorto(real.pendiente / dias)}</b> por día</> : undefined,
    etiqueta: `Por gastar del plan: ${cop(real.pendiente)}`,
    acciones: [
      { icono: Minus, etiqueta: 'Gasto', onClick: registro('egreso'), edita: true },
      { icono: Calculator, etiqueta: 'Presupuesto', href: '/presupuesto' },
      { icono: CalendarDays, etiqueta: 'Pagos', onClick: onCalendario },
      { icono: ShoppingCart, etiqueta: 'Listas', href: '/listas' },
    ],
  });

  // Deudas: lo que falta, lo pagado y el próximo pago con fecha
  const deudas = planDeudas(estado, periodoId).filter(d => !d.liquidada && (d.restante > 0 || d.pagado > 0));
  if (deudas.length) {
    const restante = deudas.reduce((s, d) => s + d.restante, 0);
    const pagado = deudas.reduce((s, d) => s + d.pagado, 0);
    const ids = new Set(deudas.map(d => d.rubro.id));
    const proximo = pagosDelMes(estado, mesActual(), hoy).filter(p => ids.has(p.rubro.id) && !p.pagado).sort((x, y) => x.dia - y.dia)[0];
    tarjetas.push({
      clave: 'deudas', nombre: 'Deudas', icono: CreditCard, titulo: 'Deudas pendientes',
      valor: restante, barra: pagado + restante > 0 ? pagado / (pagado + restante) : 0,
      pieIzq: `${deudas.length} ${deudas.length === 1 ? 'deuda' : 'deudas'} · ${pagado + restante > 0 ? Math.round((pagado / (pagado + restante)) * 100) : 0} % pagado`,
      pieDer: proximo ? `Próximo pago día ${proximo.dia}` : undefined,
      etiqueta: `Deudas pendientes: ${cop(restante)}`,
      acciones: [
        proximo
          ? { icono: CreditCard, etiqueta: 'Pagar', edita: true, onClick: () => abrirRegistro({ tipo: 'egreso', valor: proximo.valor, descripcion: proximo.rubro.nombre, categoria: proximo.categoria, rubro_id: proximo.rubro.id, fecha: hoy, mes: mesActual() }) }
          : { icono: CreditCard, etiqueta: 'Pagar', href: '/plan' },
        { icono: Target, etiqueta: 'Ver plan', href: '/plan' },
        { icono: CalendarDays, etiqueta: 'Pagos', onClick: onCalendario },
        { icono: Minus, etiqueta: 'Gasto', onClick: registro('egreso'), edita: true },
      ],
    });
  }

  // Metas: lo ahorrado frente a lo que se busca
  const metas = calcularMetas(estado, filas, periodoId).filter(x => !x.pausada && x.meta.objetivo > 0);
  if (metas.length) {
    const ahorrado = metas.reduce((s, x) => s + x.actual, 0);
    const objetivo = metas.reduce((s, x) => s + x.meta.objetivo, 0);
    const mejor = [...metas].sort((x, y) => y.pct - x.pct)[0];
    const conAporte = metas.find(x => x.meta.modo === 'aportes' && x.meta.rubro_id && x.aporteActual > 0 && !x.cumplida);
    const rubroAporte = conAporte ? estado.rubros.find(r => r.id === conAporte.meta.rubro_id) : undefined;
    const catAporte = rubroAporte ? estado.categorias.find(c => c.id === rubroAporte.categoria_id) : undefined;
    tarjetas.push({
      clave: 'metas', nombre: 'Metas', icono: Target, titulo: 'Ahorrado en metas',
      valor: ahorrado, barra: objetivo > 0 ? ahorrado / objetivo : 0,
      pieIzq: `${metas.length} ${metas.length === 1 ? 'meta' : 'metas'} · ${objetivo > 0 ? Math.round((ahorrado / objetivo) * 100) : 0} %`,
      pieDer: `${mejor.meta.nombre} al ${Math.round(mejor.pct * 100)} %`,
      etiqueta: `Ahorrado en metas: ${cop(ahorrado)} de ${cop(objetivo)}`,
      acciones: [
        conAporte && rubroAporte && catAporte
          ? { icono: ArrowDownLeft, etiqueta: 'Aportar', edita: true, onClick: () => abrirRegistro({ tipo: 'egreso', valor: conAporte.aporteActual, descripcion: `Aporte ${conAporte.meta.nombre}`, categoria: catAporte.nombre, rubro_id: rubroAporte.id, fecha: hoy, mes: periodoId }) }
          : { icono: ArrowDownLeft, etiqueta: 'Aportar', href: '/plan' },
        { icono: Plus, etiqueta: 'Nueva meta', onClick: onNuevaMeta, edita: true },
        { icono: Target, etiqueta: 'Ver metas', href: '/plan' },
        { icono: Minus, etiqueta: 'Gasto', onClick: registro('egreso'), edita: true },
      ],
    });
  }

  const i = Math.min(activa, tarjetas.length - 1);
  const actual = tarjetas[i];
  const acciones = actual.acciones.filter(x => puedeEditar || !x.edita);
  const irA = (k: number) => {
    const el = carril.current?.children[k] as HTMLElement | undefined;
    el?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  };

  return (
    <section aria-label="Resumen del mes" aria-roledescription="carrusel">
      <div className="flex items-center justify-between gap-3">
        <SelectorPeriodo pastilla />
        {tarjetas.length > 1 && <span className="shrink-0 text-[12px] font-bold text-muted" aria-live="polite">{actual.nombre} · {i + 1} de {tarjetas.length}</span>}
      </div>

      <div ref={carril}
        onScroll={e => {
          const el = e.currentTarget;
          const ancho = (el.firstElementChild as HTMLElement | null)?.offsetWidth ?? el.clientWidth;
          const n = Math.round(el.scrollLeft / (ancho + 10));
          if (n !== activa) setActiva(n);
        }}
        className="sin-barra -mx-4 mt-3 flex snap-x snap-mandatory gap-2.5 overflow-x-auto scroll-px-4 px-4 pb-1 lg:mx-0 lg:scroll-px-0 lg:px-0">
        {tarjetas.map((t, k) => (
          <article key={t.clave} aria-roledescription="tarjeta" aria-label={`${t.nombre}, ${k + 1} de ${tarjetas.length}. ${t.etiqueta}`}
            className={cx('flex min-h-[176px] w-[calc(100%-28px)] shrink-0 snap-center flex-col rounded-[26px] px-[18px] py-4 lg:w-[calc(50%-5px)]',
              t.oscura ? 'zona-oscura' : 'bg-surface shadow-card')}>
            <p className="flex items-center justify-between gap-2 text-[13px] font-semibold text-muted">
              <span className="truncate first-letter:uppercase">{t.titulo}</span>
              <span className={cx('grid size-[30px] shrink-0 place-items-center rounded-full', t.oscura ? 'bg-surface text-ink' : 'bg-panel text-ink shadow-card')} aria-hidden>
                <t.icono className="size-[15px]" />
              </span>
            </p>
            <p className={cx('mt-1 truncate text-[clamp(34px,10.5vw,44px)] leading-[1.05] font-semibold tracking-[-0.045em] tabular-nums', t.negativo ? 'text-neg-text' : 'text-ink')}>
              {t.negativo && '−'}<span className="relative top-[0.32em] mr-[3px] align-top text-[0.42em] tracking-normal">$</span>{numero(Math.abs(t.valor))}
            </p>
            <span className={cx('mt-3 block h-[5px] overflow-hidden rounded-full', t.oscura ? 'bg-surface-2' : 'bg-surface-2')} aria-hidden>
              <span className="block h-full rounded-full bg-ink transition-[width] duration-500" style={{ width: `${Math.min(1, Math.max(0, t.barra)) * 100}%` }} />
            </span>
            <p className="mt-auto flex items-center justify-between gap-3 pt-3 text-[12px] text-muted">
              <span className="min-w-0 truncate">{t.pieIzq}</span>
              {t.pieDer && <span className="shrink-0 whitespace-nowrap tabular-nums">{t.pieDer}</span>}
            </p>
          </article>
        ))}
      </div>

      {tarjetas.length > 1 && (
        <div className="mt-2 flex justify-center gap-1.5" role="group" aria-label="Elegir tarjeta">
          {tarjetas.map((t, k) => (
            <button key={t.clave} type="button" onClick={() => irA(k)} aria-label={`Ver ${t.nombre}`} aria-current={k === i}
              className="foco relative grid h-5 place-items-center px-0.5 after:absolute after:-inset-2">
              <span className={cx('block h-1.5 rounded-full transition-all duration-300', k === i ? 'w-[18px] bg-ink' : 'w-1.5 bg-surface-3')} />
            </button>
          ))}
        </div>
      )}

      {/* Acciones de la tarjeta que se ve */}
      <div key={actual.clave} className="mt-2 grid auto-cols-fr grid-flow-col gap-1.5 animate-[desplegar_220ms_ease-out] motion-reduce:animate-none">
        {acciones.map(x => {
          const clase = "foco relative inline-flex h-11 min-w-0 items-center justify-center gap-1 rounded-full bg-surface px-2 text-[12.5px] font-bold text-ink shadow-card transition hover:bg-surface-2 active:scale-[0.96] [&_svg]:size-3.5 [&_svg]:shrink-0";
          const dentro = <><x.icono strokeWidth={2.4} aria-hidden /><span className="truncate">{x.etiqueta}</span></>;
          return x.href
            ? <Link key={x.etiqueta} href={x.href} className={clase}>{dentro}</Link>
            : <button key={x.etiqueta} type="button" onClick={x.onClick} className={clase}>{dentro}</button>;
        })}
      </div>
    </section>
  );
}
