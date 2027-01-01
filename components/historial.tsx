'use client';
// Historial de movimientos del mes (docs/plans/propuestas-movimientos.html, propuesta 1 · Extracto): agrupado por día
// con su total, filtros Todos / Entra / Sale, buscador (descripción, categoría, ítem, comercio, medio, tarjeta, persona) y filtros rápidos (con tarjeta,
// categorías, personas). Cada fila lleva el logo del comercio o el ícono de la categoría, la inicial de quien lo
// registró, el medio con su ícono y, si fue con tarjeta, en qué mes se paga.
import { ArrowDownLeft, ArrowUpRight, Banknote, CreditCard, Landmark, Plus, ReceiptText, Search, Wallet, X, type LucideIcon } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useDatos } from './proveedor';
import { BotonPrimario, cx } from './ui/botones';
import { Vacio } from './ui/estructura';
import { LogoComercio } from './ui/logo-comercio';
import { pagoDeMovimiento } from '@/lib/calculos';
import { comercioDeMovimiento } from '@/lib/comercios';
import { conSigno, cop, copCorto, fechaCorta, fechaLarga } from '@/lib/formato';
import { iconoDe, iconoRubro } from '@/lib/iconos';
import { etiquetaMes } from '@/lib/meses';
import { iniciales, miembroDe, quienFue } from '@/lib/miembros';
import { etiquetaMedio, type Movimiento } from '@/lib/tipos';

type Filtro = 'todos' | 'ingreso' | 'egreso';

const ICONO_MEDIO: Record<string, LucideIcon> = { 'Débito / transferencia': Landmark, Efectivo: Banknote, 'Tarjeta de crédito': CreditCard };
const MEDIO_CORTO: Record<string, string> = { 'Débito / transferencia': 'Débito', Efectivo: 'Efectivo', 'Tarjeta de crédito': 'Tarjeta' };

const normalizar = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
/** Total de un día, en gris como el título (el color queda para cada movimiento que entra) */
const totalDia = (v: number) => (Math.round(v) === 0 ? cop(0) : conSigno(Math.abs(Math.round(v)), v > 0 ? 'ingreso' : 'egreso'));
const neto = (ms: Movimiento[]) => ms.reduce((s, m) => s + (m.tipo === 'ingreso' ? m.valor : -m.valor), 0);

/** "+$ 1.875.243" en verde o "−$ 50.000" en rojo (total de un día o de lo filtrado). */
function Neto({ valor, className }: { valor: number; className?: string }) {
  const v = Math.round(valor);
  return <span className={cx('tabular-nums', v > 0 ? 'text-pos-text' : v < 0 ? 'text-neg-text' : 'text-muted', className)}>{v === 0 ? cop(0) : conSigno(Math.abs(v), v > 0 ? 'ingreso' : 'egreso')}</span>;
}

type Chip = { clave: string; etiqueta: string; icono?: LucideIcon; cumple: (m: Movimiento) => boolean };

export function HistorialMovimientos({ movs }: { movs: Movimiento[] }) {
  const { estado, abrirRegistro, verRecibo, esNegocio, puedeEditar } = useDatos();
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const [busqueda, setBusqueda] = useState('');
  const [chip, setChip] = useState<string | null>(null);

  // Texto donde se busca cada movimiento (sin tildes)
  const buscable = useMemo(() => new Map(movs.map(m => [m.id, normalizar([
    m.descripcion, m.categoria, estado.rubros.find(r => r.id === m.rubro_id)?.nombre, comercioDeMovimiento(m)?.nombre,
    m.medio, estado.rubros.find(r => r.id === m.tarjeta_id)?.nombre, quienFue(estado, m.creado_por),
  ].filter(Boolean).join(' '))])), [movs, estado]);

  // Filtros rápidos: con tarjeta (con su total; antes era un aviso aparte), las categorías más usadas y cada persona
  const chips = useMemo(() => {
    const lista: Chip[] = [];
    const conTarjeta = movs.filter(m => m.tipo === 'egreso' && m.medio === 'Tarjeta de crédito').reduce((s, m) => s + m.valor, 0);
    if (conTarjeta > 0) lista.push({ clave: 'tarjeta', etiqueta: `Con tarjeta · ${copCorto(conTarjeta)}`, icono: CreditCard, cumple: m => m.medio === 'Tarjeta de crédito' });
    const porCat = new Map<string, number>();
    for (const m of movs) porCat.set(m.categoria, (porCat.get(m.categoria) ?? 0) + 1);
    for (const [c] of [...porCat].sort((a, b) => b[1] - a[1]).slice(0, 4)) lista.push({ clave: `cat:${c}`, etiqueta: c, cumple: m => m.categoria === c });
    const personas = [...new Set(movs.map(m => m.creado_por).filter((x): x is string => !!x))];
    if (personas.length > 1) for (const p of personas) {
      const n = quienFue(estado, p);
      if (n) lista.push({ clave: `quien:${p}`, etiqueta: n, cumple: m => m.creado_por === p });
    }
    return lista;
  }, [movs, estado]);

  const q = normalizar(busqueda.trim());
  const elegido = chips.find(c => c.clave === chip);
  const lista = movs.filter(m => (filtro === 'todos' || m.tipo === filtro) && (!q || buscable.get(m.id)?.includes(q)) && (!elegido || elegido.cumple(m)));
  const porDia = new Map<string, Movimiento[]>();
  for (const m of lista) porDia.set(m.fecha, [...(porDia.get(m.fecha) ?? []), m]);
  const filtrando = !!q || !!elegido || filtro !== 'todos';

  if (movs.length === 0) {
    return (
      <section className="rounded-3xl bg-surface shadow-card" aria-label="Historial">
        <Vacio
          icono={ReceiptText}
          titulo="Aún no hay movimientos este mes"
          texto={esNegocio
            ? 'Aquí aparecen las ventas cobradas de los pedidos y los gastos que registres (arriendo, insumos, sueldos).'
            : 'Registren cada salida, domicilio o compra: así encuentran la fuga antes de que se coma el plan.'}
          accion={puedeEditar ? <BotonPrimario onClick={() => abrirRegistro()}><Plus /> {esNegocio ? 'Registrar un gasto' : 'Registrar el primero'}</BotonPrimario> : undefined}
        />
      </section>
    );
  }

  const tipos: { valor: Filtro; etiqueta: string; icono?: LucideIcon }[] = [
    { valor: 'todos', etiqueta: 'Todos' }, { valor: 'ingreso', etiqueta: 'Entra', icono: ArrowDownLeft }, { valor: 'egreso', etiqueta: 'Sale', icono: ArrowUpRight },
  ];
  const clasePastilla = (on: boolean) => cx('foco inline-flex h-9 max-w-[220px] shrink-0 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-bold transition active:scale-[0.97]',
    on ? 'bg-ink text-on-ink' : 'bg-surface text-ink-2 hover:bg-surface-2');

  return (
    <section aria-label="Historial">
      <h2 className="sr-only">Historial: {lista.length} {lista.length === 1 ? 'movimiento' : 'movimientos'}</h2>
      {/* Buscador */}
      <label className="flex h-12 items-center gap-2 rounded-full bg-surface px-4 focus-within:ring-2 focus-within:ring-accent">
        <Search className="size-[18px] shrink-0 text-muted" aria-hidden />
        <input type="search" value={busqueda} onChange={e => setBusqueda(e.target.value)} enterKeyHint="search"
          placeholder="Buscar: Éxito, mercado, Visa…" aria-label="Buscar movimientos"
          className="min-w-0 flex-1 bg-transparent text-[14px] text-ink outline-none placeholder:text-muted [&::-webkit-search-cancel-button]:hidden" />
        {busqueda && (
          <button type="button" onClick={() => setBusqueda('')} aria-label="Borrar la búsqueda" className="foco -mr-2 grid size-9 place-items-center rounded-full text-muted hover:text-ink">
            <X className="size-4" />
          </button>
        )}
      </label>

      {/* Todos / Entra / Sale y filtros rápidos, en una sola fila que se desliza */}
      <div className="sin-barra -mx-4 mt-2.5 flex gap-1.5 overflow-x-auto px-4 py-0.5 lg:mx-0 lg:flex-wrap lg:px-0" role="group" aria-label="Filtros">
        {tipos.map(t => (
          <button key={t.valor} type="button" aria-pressed={filtro === t.valor} onClick={() => setFiltro(t.valor)} className={clasePastilla(filtro === t.valor)}>
            {t.icono && <t.icono className="size-3.5 shrink-0" strokeWidth={2.4} aria-hidden />}{t.etiqueta}
          </button>
        ))}
        {chips.length > 0 && <span className="my-1.5 w-px shrink-0 bg-line" aria-hidden />}
        {chips.map(c => {
          const on = chip === c.clave;
          return (
            <button key={c.clave} type="button" aria-pressed={on} onClick={() => setChip(on ? null : c.clave)} className={clasePastilla(on)}>
              {c.icono && <c.icono className="size-3.5 shrink-0" aria-hidden />}
              <span className="truncate">{c.etiqueta}</span>
            </button>
          );
        })}
      </div>

      {filtrando && lista.length > 0 && (
        <p className="mt-3 px-1.5 text-[12px] text-muted">{lista.length} {lista.length === 1 ? 'movimiento' : 'movimientos'} · <Neto valor={neto(lista)} className="font-semibold" /></p>
      )}

      {lista.length === 0 ? (
        <div className="mt-3 rounded-[22px] bg-surface py-8 text-center">
          <p className="text-[14px] font-semibold">Nada con esos filtros</p>
          <button type="button" onClick={() => { setBusqueda(''); setChip(null); setFiltro('todos'); }}
            className="foco mt-2 inline-flex h-10 items-center rounded-full px-3 text-[13px] font-semibold text-ink-2 hover:text-ink">
            Quitar los filtros
          </button>
        </div>
      ) : (
        [...porDia.entries()].map(([fecha, ms]) => (
          <section key={fecha} aria-label={fechaLarga(fecha)}>
            <h3 className="flex items-baseline justify-between px-1.5 pt-4 pb-2 text-[11px] font-extrabold tracking-[0.1em] text-muted uppercase">
              <span>{fechaLarga(fecha)}</span>
              <span className="text-[12px] font-bold tracking-normal normal-case tabular-nums">{totalDia(neto(ms))}</span>
            </h3>
            <ul className="rounded-[22px] bg-surface px-2.5 shadow-card">
              {ms.map(m => <FilaHistorial key={m.id} m={m} onClick={() => verRecibo(m.id)} />)}
            </ul>
          </section>
        ))
      )}
    </section>
  );
}

/** Una fila del historial: logo o ícono (con la inicial de quien lo registró), descripción, medio e ítem, y el monto. */
export function FilaHistorial({ m, onClick, conFecha }: { m: Movimiento; onClick: () => void; /** En listas sin días (Inicio): la fecha va en el detalle */ conFecha?: boolean }) {
  const { estado, esNegocio } = useDatos();
  const ingreso = m.tipo === 'ingreso';
  // El emoji del rubro (el que eligió el usuario gana sobre el del comercio); si no hay rubro, el de la categoría
  const rubro = m.rubro_id != null ? estado.rubros.find(r => r.id === m.rubro_id) : undefined;
  const comercio = rubro?.icono ? null : comercioDeMovimiento(m);
  const Icono = rubro ? iconoRubro(rubro, estado.categorias.find(c => c.id === rubro.categoria_id)) : iconoDe(m.categoria, estado.categorias);
  const quien = miembroDe(estado, m.creado_por);
  const tarjeta = estado.rubros.find(r => r.id === m.tarjeta_id)?.nombre;
  const Medio = ICONO_MEDIO[m.medio] ?? Wallet;
  const medio = tarjeta ?? (esNegocio ? etiquetaMedio(m.medio) : MEDIO_CORTO[m.medio] ?? m.medio);
  const item = estado.rubros.find(r => r.id === m.rubro_id)?.nombre ?? m.categoria;
  const pago = !ingreso && m.medio === 'Tarjeta de crédito' ? pagoDeMovimiento(estado, m) : null;
  return (
    <li className="border-t border-line first:border-t-0">
      <button type="button" onClick={onClick}
        aria-label={`${m.descripcion}, ${conSigno(m.valor, m.tipo)}, ${item}, ${medio}${quien ? `, registró ${quien.nombre}` : ''}`}
        className="foco -mx-1 flex min-h-[62px] w-[calc(100%+0.5rem)] items-center gap-3 rounded-xl px-1 py-2.5 text-left transition hover:bg-surface-2">
        <span className="relative shrink-0">
          {/* Logo redondo del comercio, o el ícono en un círculo blanco (sin color de categoría: el color es solo del logo) */}
          {comercio ? <LogoComercio comercio={comercio} className="size-[42px]! rounded-full! bg-panel! shadow-card" /> : (
            <span className={cx('grid size-[42px] place-items-center rounded-full bg-panel shadow-card', ingreso ? 'text-pos-text' : 'text-ink-2')}>
              {Icono ? <Icono className="size-[22px]" /> : <ArrowDownLeft className="size-[19px]" strokeWidth={2.2} />}
            </span>
          )}
          {quien && (
            <span className="absolute -right-1 -bottom-1 grid size-[18px] place-items-center rounded-full bg-ink text-[8px] font-extrabold text-on-ink ring-2 ring-surface" title={`Registró ${quien.nombre}`} aria-hidden>
              {iniciales(quien.nombre).slice(0, 1)}
            </span>
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[14.5px] font-bold tracking-[-0.01em]">{m.descripcion}</span>
          <span className="flex min-w-0 items-center gap-1 text-[11.5px] text-muted">
            {/* El ícono del medio solo cuando es tarjeta (lo que se paga después) */}
            {m.medio === 'Tarjeta de crédito' && <Medio className="size-3 shrink-0" aria-hidden />}
            <span className="truncate">{conFecha && `${fechaCorta(m.fecha)} · `}{item} · {medio}</span>
          </span>
        </span>
        <span className="shrink-0 text-right">
          {/* Lo que sale va en tinta con su −; solo lo que entra se pinta (verde, con +) */}
          <span className={cx('block text-[14.5px] font-bold tracking-[-0.02em] whitespace-nowrap tabular-nums', ingreso ? 'text-pos-text' : 'text-ink')}>{conSigno(m.valor, m.tipo)}</span>
          {pago && <span className="block text-[10.5px] font-semibold text-muted">se paga en {etiquetaMes(pago.mesPago).split(' ')[0].toLowerCase()}</span>}
        </span>
      </button>
    </li>
  );
}
