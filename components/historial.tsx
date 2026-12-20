'use client';
// Historial de movimientos del mes (propuesta "Pulido"): agrupado por día con su total, filtro Todos / Ingresos /
// Egresos, buscador (descripción, categoría, ítem, comercio, medio, tarjeta, persona) y filtros rápidos (con tarjeta,
// categorías, personas). Cada fila lleva el logo del comercio o el ícono de la categoría, la inicial de quien lo
// registró, el medio con su ícono y, si fue con tarjeta, en qué mes se paga.
import { ArrowDownLeft, Banknote, CreditCard, Landmark, Plus, ReceiptText, Search, Wallet, X, type LucideIcon } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useDatos } from './proveedor';
import { BotonPrimario, cx } from './ui/botones';
import { Tarjeta, Vacio } from './ui/estructura';
import { LogoComercio } from './ui/logo-comercio';
import { Segmentado } from './ui/segmentado';
import { pagoDeMovimiento } from '@/lib/calculos';
import { colorCategoria } from '@/lib/colores';
import { comercioDeMovimiento } from '@/lib/comercios';
import { conSigno, cop, fechaLarga } from '@/lib/formato';
import { iconoDe } from '@/lib/iconos';
import { etiquetaMes } from '@/lib/meses';
import { iniciales, miembroDe, quienFue } from '@/lib/miembros';
import { etiquetaMedio, type Movimiento } from '@/lib/tipos';

type Filtro = 'todos' | 'ingreso' | 'egreso';

const ICONO_MEDIO: Record<string, LucideIcon> = { 'Débito / transferencia': Landmark, Efectivo: Banknote, 'Tarjeta de crédito': CreditCard };
const MEDIO_CORTO: Record<string, string> = { 'Débito / transferencia': 'Débito', Efectivo: 'Efectivo', 'Tarjeta de crédito': 'Tarjeta' };

const normalizar = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const neto = (ms: Movimiento[]) => ms.reduce((s, m) => s + (m.tipo === 'ingreso' ? m.valor : -m.valor), 0);

/** "+$ 1.875.243" en verde o "−$ 50.000" en rojo (total de un día o de lo filtrado). */
function Neto({ valor, className }: { valor: number; className?: string }) {
  const v = Math.round(valor);
  return <span className={cx('tabular-nums', v > 0 ? 'text-pos-text' : v < 0 ? 'text-neg-text' : 'text-muted', className)}>{v === 0 ? cop(0) : conSigno(Math.abs(v), v > 0 ? 'ingreso' : 'egreso')}</span>;
}

type Chip = { clave: string; etiqueta: string; icono?: LucideIcon; cumple: (m: Movimiento) => boolean };

export function HistorialMovimientos({ movs }: { movs: Movimiento[] }) {
  const { estado, abrirRegistro, verRecibo, esNegocio } = useDatos();
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const [busqueda, setBusqueda] = useState('');
  const [chip, setChip] = useState<string | null>(null);

  // Texto donde se busca cada movimiento (sin tildes)
  const buscable = useMemo(() => new Map(movs.map(m => [m.id, normalizar([
    m.descripcion, m.categoria, estado.rubros.find(r => r.id === m.rubro_id)?.nombre, comercioDeMovimiento(m)?.nombre,
    m.medio, estado.rubros.find(r => r.id === m.tarjeta_id)?.nombre, quienFue(estado, m.creado_por),
  ].filter(Boolean).join(' '))])), [movs, estado]);

  // Filtros rápidos: con tarjeta, las categorías más usadas y cada persona que registró
  const chips = useMemo(() => {
    const lista: Chip[] = [];
    if (movs.some(m => m.medio === 'Tarjeta de crédito')) lista.push({ clave: 'tarjeta', etiqueta: 'Con tarjeta', icono: CreditCard, cumple: m => m.medio === 'Tarjeta de crédito' });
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

  return (
    <Tarjeta ancha titulo="Historial"
      subtitulo={<>{lista.length} {lista.length === 1 ? 'movimiento' : 'movimientos'}{lista.length > 0 && <> · <Neto valor={neto(lista)} className="font-semibold" /></>}</>}>
      {movs.length === 0 ? (
        <Vacio
          icono={ReceiptText}
          titulo="Aún no hay movimientos este mes"
          texto={esNegocio
            ? 'Aquí aparecen las ventas cobradas de los pedidos y los gastos que registres (arriendo, insumos, sueldos).'
            : 'Registren cada salida, domicilio o compra: así encuentran la fuga antes de que se coma el plan.'}
          accion={<BotonPrimario onClick={() => abrirRegistro()}><Plus /> {esNegocio ? 'Registrar un gasto' : 'Registrar el primero'}</BotonPrimario>}
        />
      ) : (
        <>
          <Segmentado etiqueta="Filtrar" valor={filtro} onChange={setFiltro} className="-mt-1"
            opciones={[{ valor: 'todos', etiqueta: 'Todos' }, { valor: 'ingreso', etiqueta: 'Ingresos', tono: 'pos' }, { valor: 'egreso', etiqueta: 'Egresos', tono: 'neg' }]} />

          {/* Buscador */}
          <label className="mt-3 flex h-11 items-center gap-2 rounded-[14px] bg-panel px-3 shadow-card focus-within:ring-2 focus-within:ring-accent">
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

          {/* Filtros rápidos */}
          {chips.length > 0 && (
            <div className="sin-barra -mx-1 mt-2.5 flex gap-1.5 overflow-x-auto px-1 py-0.5" role="group" aria-label="Filtros rápidos">
              {chips.map(c => {
                const on = chip === c.clave;
                return (
                  <button key={c.clave} type="button" aria-pressed={on} onClick={() => setChip(on ? null : c.clave)}
                    className={cx('foco inline-flex h-9 max-w-[200px] shrink-0 items-center gap-1.5 rounded-full px-3 text-[12px] font-bold shadow-card transition active:scale-[0.97]',
                      on ? 'bg-ink text-on-ink' : 'bg-panel text-ink-2 hover:bg-surface-2')}>
                    {c.icono && <c.icono className="size-3.5 shrink-0" aria-hidden />}
                    <span className="truncate">{c.etiqueta}</span>
                  </button>
                );
              })}
            </div>
          )}

          {lista.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-[14px] font-semibold">Nada con esos filtros</p>
              {filtrando && (
                <button type="button" onClick={() => { setBusqueda(''); setChip(null); setFiltro('todos'); }}
                  className="foco mt-2 inline-flex h-10 items-center rounded-full px-3 text-[13px] font-semibold text-ink-2 hover:text-ink">
                  Quitar los filtros
                </button>
              )}
            </div>
          ) : (
            [...porDia.entries()].map(([fecha, ms]) => (
              <section key={fecha} aria-label={fechaLarga(fecha)}>
                <h3 className="flex items-baseline justify-between px-1.5 pt-4 pb-1.5 text-[12px] font-bold text-muted">
                  <span>{fechaLarga(fecha)}</span>
                  <Neto valor={neto(ms)} />
                </h3>
                <ul className="-mx-1.5 rounded-[18px] bg-panel px-2.5 shadow-card sm:mx-0">
                  {ms.map(m => <FilaHistorial key={m.id} m={m} onClick={() => verRecibo(m.id)} />)}
                </ul>
              </section>
            ))
          )}
        </>
      )}
    </Tarjeta>
  );

}

/** Una fila del historial: logo o ícono (con la inicial de quien lo registró), descripción, medio e ítem, y el monto. */
function FilaHistorial({ m, onClick }: { m: Movimiento; onClick: () => void }) {
  const { estado, esNegocio } = useDatos();
  const ingreso = m.tipo === 'ingreso';
  const comercio = comercioDeMovimiento(m);
  const Icono = ingreso ? null : iconoDe(m.categoria, estado.categorias);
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
        className="foco -mx-1 flex w-[calc(100%+0.5rem)] items-center gap-3 rounded-xl px-1 py-2.5 text-left transition hover:bg-surface">
        <span className="relative shrink-0">
          {comercio ? <LogoComercio comercio={comercio} className="size-10! rounded-[13px]!" /> : (
            <span data-cat={ingreso ? undefined : colorCategoria(m.categoria, estado.categorias)}
              className={cx('grid size-10 place-items-center rounded-[13px]', ingreso ? 'bg-pos-soft text-pos-text' : 'bg-surface-2 text-ink-2')}>
              {Icono ? <Icono className="size-[19px]" strokeWidth={1.9} /> : <ArrowDownLeft className="size-[19px]" strokeWidth={2.2} />}
            </span>
          )}
          {quien && (
            <span className="absolute -right-1 -bottom-1 grid size-[18px] place-items-center rounded-full bg-ink text-[8px] font-extrabold text-on-ink ring-2 ring-panel" title={`Registró ${quien.nombre}`} aria-hidden>
              {iniciales(quien.nombre).slice(0, 1)}
            </span>
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[14px] font-bold">{m.descripcion}</span>
          <span className="flex min-w-0 items-center gap-1 text-[12px] text-muted">
            <Medio className="size-3 shrink-0" aria-hidden />
            <span className="truncate">{medio} · {item}</span>
          </span>
        </span>
        <span className="shrink-0 text-right">
          <span className={cx('block text-[14px] font-extrabold whitespace-nowrap tabular-nums', ingreso ? 'text-pos-text' : 'text-neg-text')}>{conSigno(m.valor, m.tipo)}</span>
          {pago && <span className="block text-[11px] text-muted">se paga en {etiquetaMes(pago.mesPago).split(' ')[0].toLowerCase()}</span>}
        </span>
      </button>
    </li>
  );
}
