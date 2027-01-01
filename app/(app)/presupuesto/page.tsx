'use client';
import { ArrowDownLeft, ArrowRight, BellRing, Calculator, CalendarClock, CalendarDays, CalendarMinus, CalendarPlus, Check, ChevronDown, ChevronLeft, Equal, Circle, CircleCheck, Copy, CreditCard, Ellipsis, Eraser, FolderPlus, Plane, Plus, Repeat, Sparkles, Target, Trash2, TrendingDown, TrendingUp } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { HojaDeuda, HojaEvento, type EventoSel } from '@/components/deudas';
import { HojaMeta } from '@/components/metas';
import { useDatos } from '@/components/proveedor';
import { AccionesHeroe, BarraDato, BotonHeroe, ChipDato, CifraHeroe, EtiquetaHeroe, FilaChips, TarjetaDato, partirMonto } from '@/components/ui/heroe';
import { SelectorPeriodo } from '@/components/selector-periodo';
import { ConDatos } from '@/components/shell';
import { BotonAcento, BotonSecundario, PastillaSuave, cx } from '@/components/ui/botones';
import { Campo, Entrada, EntradaDinero, Selector } from '@/components/ui/campos';
import { Insignia, Medidor } from '@/components/ui/datos';
import { EncabezadoPantalla, Tarjeta } from '@/components/ui/estructura';
import { Hoja } from '@/components/ui/hoja';
import { Segmentado } from '@/components/ui/segmentado';
import { SelectorIcono } from '@/components/ui/selector-icono';
import { SelectorMeses } from '@/components/ui/selector-meses';
import { Interruptor } from '@/components/ui/interruptor';
import { TecladoMonto } from '@/components/ui/teclado';
import { silenciados, silenciar } from '@/lib/pagos';
import { calcularMetas, esFlexible, mesesConValor, movimientosDe, planDeudas, planVsReal, realPorCategoria, recibidoPorRubro, rubroVisible, valorCelda, type ItemPlanReal } from '@/lib/calculos';
import { EstadoCategoria, EstadoPago, GastosExtra } from '@/components/plan-vs-real';
import { conSigno, cop, copCorto, delta, fechaCorta, hoyISO, cifra, numero, pct } from '@/lib/formato';
import { iconoCategoria, iconoRubro } from '@/lib/iconos';
import { detectarComercio } from '@/lib/comercios';
import { LogoComercio } from '@/components/ui/logo-comercio';
import { colorCategoria } from '@/lib/colores';
import { diaSueldo, diasDeCobro, etiquetaMes, mesAnterior, mesSiguiente } from '@/lib/meses';
import { claveCelda, CONTROLES, DIAS_COBRO, MEDIOS_PAGO, type Categoria, type ControlRubro, type DatosRubro, type DiasCobro, type Estado, type Meta, type Periodo, type Rubro, type Seccion } from '@/lib/tipos';

type Grupo = 'ingreso' | 'operativo' | 'compromisos' | 'ahorro';
const GRUPOS: { valor: Grupo; etiqueta: string; titulo: string; secciones: Seccion[] }[] = [
  { valor: 'ingreso', etiqueta: 'Ingresos', titulo: 'Ingresos', secciones: ['ingreso'] },
  { valor: 'operativo', etiqueta: 'Gastos', titulo: 'Gastos del hogar', secciones: ['operativo'] },
  { valor: 'compromisos', etiqueta: 'Deudas', titulo: 'Deudas, viajes y eventos', secciones: ['deuda', 'evento'] },
  { valor: 'ahorro', etiqueta: 'Ahorro', titulo: 'Ahorro y metas', secciones: ['ahorro'] },
];
const NOMBRE_SECCION: Record<Seccion, string> = {
  ingreso: 'Ingreso', operativo: 'Gasto del hogar', deuda: 'Pago de deuda', evento: 'Viaje o evento', ahorro: 'Ahorro',
};

export default function Presupuesto() {
  return (
    <ConDatos>
      <VistaPresupuesto />
    </ConDatos>
  );
}

function VistaPresupuesto() {
  const [vista, setVista] = useState<'mes' | 'tabla'>('mes');
  useEffect(() => {
    try { if (localStorage.getItem('fh-vista-presupuesto') === 'tabla' && matchMedia('(min-width: 1024px)').matches) setVista('tabla'); } catch { /* */ }
  }, []);
  const cambiar = (v: 'mes' | 'tabla') => {
    setVista(v);
    try { localStorage.setItem('fh-vista-presupuesto', v); } catch { /* */ }
  };

  return (
    <>
      <EncabezadoPantalla
        centrado
        titulo="Presupuesto"
        subtitulo={<>Plan mes a mes · <b className="font-semibold text-ink">toca un valor para editarlo</b></>}
        derecha={
          <div className="hidden lg:block">
            <Segmentado
              etiqueta="Vista"
              valor={vista}
              onChange={cambiar}
              opciones={[{ valor: 'mes', etiqueta: 'Por mes' }, { valor: 'tabla', etiqueta: 'Todos los meses' }]}
              className="w-[280px]"
            />
          </div>
        }
      />
      {vista === 'tabla' ? <TablaCompleta /> : <PorMes />}
      <MesesDelPlan />
    </>
  );
}

/* ---------------- Vista por mes ---------------- */
function PorMes() {
  const { estado, periodoId, fila, filas } = useDatos();
  const [grupo, setGrupo] = useState<Grupo>('operativo');
  const [editando, setEditando] = useState<Rubro | null>(null);
  const [nuevoEn, setNuevoEn] = useState<Categoria | null>(null);
  const [categoria, setCategoria] = useState<{ abierta: boolean; cat: Categoria | null }>({ abierta: false, cat: null });
  const [copiando, setCopiando] = useState(false);
  const [vaciando, setVaciando] = useState(false);
  // Categorías donde se despliegan los rubros de otros meses, y rubros que se están editando
  // (no se esconden aunque queden en $ 0 mientras se escribe). Se reinician al cambiar de mes.
  const [abiertas, setAbiertas] = useState<Set<number>>(new Set());
  const [retener, setRetener] = useState<Set<number>>(new Set());
  useEffect(() => { setAbiertas(new Set()); setRetener(new Set()); }, [periodoId]);
  if (!fila) return null;
  const g = GRUPOS.find(x => x.valor === grupo)!;
  const cats = estado.categorias.filter(c => g.secciones.includes(c.seccion));
  const mesVacio = fila.ingresos === 0 && fila.egresos === 0;
  const idx = estado.periodos.findIndex(p => p.id === periodoId);
  const sugerido = estado.periodos[idx + 1] ?? estado.periodos[idx - 1];
  const recibido = realPorCategoria(estado, periodoId, 'ingreso');
  // Lo pagado de cada ítem y los gastos extra (sin ítem) del mes, por categoría
  const pvr = planVsReal(estado, periodoId, fila);
  const pagos = new Map(pvr.filas.flatMap(f => f.items).map(x => [x.rubro.id, x]));
  // Mes anterior del plan, para comparar cada grupo
  const anterior = filas[filas.findIndex(x => x.periodo.id === periodoId) - 1];
  const recibidos = recibidoPorRubro(estado, periodoId);
  const alternar = (id: number) => setAbiertas(s => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  return (
    <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start lg:gap-6">
      <div className="flex flex-col gap-4 lg:sticky lg:top-6 lg:col-span-4">
        <section className="flex relative flex-col gap-5 lg:rounded-3xl lg:bg-surface lg:p-6 lg:shadow-card">
          <SelectorPeriodo />
          <div className="flex flex-col gap-3">
            <EtiquetaHeroe icono={Calculator}>{fila.flujo < 0 ? 'Falta en el mes' : 'Sobra en el mes'}</EtiquetaHeroe>
            <CifraHeroe valor={fila.flujo} de={fila.ingresos > 0 ? `/ ${copCorto(fila.ingresos)}` : undefined} />
            <p className="text-[13px] text-muted">
              En la cuenta al cierre: <b className={cx('font-semibold', fila.caja < 0 ? 'text-neg-text' : 'text-ink')}>{cop(fila.caja)}</b>
            </p>
          </div>
          <FilaChips>
            <ChipDato tono="pos" valor={`+${copCorto(fila.ingresos)}`} de=" entra" />
            <ChipDato tono="neg" valor={`−${copCorto(fila.egresos)}`} de=" sale" />
          </FilaChips>
          {!mesVacio && (
            <AccionesHeroe>
              {estado.periodos.length > 1 && <BotonHeroe icono={Copy} onClick={() => setCopiando(true)}>Copiar mes</BotonHeroe>}
              <BotonHeroe variante="secundario" icono={Eraser} onClick={() => setVaciando(true)}>Dejar en $ 0</BotonHeroe>
            </AccionesHeroe>
          )}
        </section>

        {/* Una tarjeta por grupo: al tocarla se ven sus categorías abajo. Cada una se compara con el mes anterior del plan */}
        <div className="grid grid-cols-2 gap-3">
          {([
            ['ingreso', 'Ingresos', fila.ingresos, 'Lo que entra'],
            ['operativo', 'Gastos', fila.operativo, 'Del hogar'],
            ['compromisos', 'Deudas', fila.deudas + fila.eventos, fila.eventos > 0 ? `Viajes ${copCorto(fila.eventos)}` : 'Y eventos'],
            ['ahorro', 'Ahorro', fila.ahorro, 'Y metas'],
          ] as const).map(([v, titulo, valor, sub]) => {
            const [num, unidad] = partirMonto(copCorto(valor));
            const color = ({ ingreso: undefined, operativo: 'ambar', compromisos: 'fucsia', ahorro: 'indigo' } as const)[v];
            const antes = anterior ? ({ ingreso: anterior.ingresos, operativo: anterior.operativo, compromisos: anterior.deudas + anterior.eventos, ahorro: anterior.ahorro } as const)[v] : null;
            return (
              <TarjetaDato key={v} titulo={titulo} subtitulo={sub} valor={num} unidad={unidad}
                nota={antes !== null && anterior ? <VsMesAnterior valor={valor} antes={antes} mes={anterior.periodo.etiqueta} subirEsBueno={v === 'ingreso' || v === 'ahorro'} /> : undefined}
                tono={v === 'ingreso' && valor > 0 ? 'pos' : undefined}
                activa={grupo === v} onClick={() => setGrupo(v)} color={color}
                visual={<BarraDato valor={v === 'ingreso' ? (fila.ingresos > 0 ? 1 : 0) : fila.ingresos > 0 ? valor / fila.ingresos : 0} tono="pos" color={color} />}
                etiqueta={`${titulo}: ${cop(valor)}${v !== 'ingreso' && fila.ingresos > 0 ? `, ${Math.round((valor / fila.ingresos) * 100)} % de lo que entra` : ''}. Ver sus categorías`} />
            );
          })}
        </div>
        {mesVacio && sugerido && (
          <section className="flex items-start gap-4 rounded-3xl bg-surface p-5 shadow-card">
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-accent-soft text-accent-strong"><Copy className="size-5" /></span>
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-semibold">{fila.periodo.etiqueta} está en $ 0</p>
              <p className="mt-1 text-[13px] text-muted">Arranca con los ingresos y gastos de otro mes y ajusta lo que cambie.</p>
              <BotonAcento className="mt-4 h-10 px-4 text-[14px]" onClick={() => setCopiando(true)}>
                <Copy /> Copiar de {sugerido.etiqueta}
              </BotonAcento>
            </div>
          </section>
        )}
      </div>
      <HojaCopiarMes abierta={copiando} onCerrar={() => setCopiando(false)} desdeSugerido={sugerido?.id} />
      <HojaVaciarMes abierta={vaciando} onCerrar={() => setVaciando(false)} />

      <div className="flex flex-col gap-4 lg:col-span-8">
        <Segmentado etiqueta="Sección del presupuesto" valor={grupo} onChange={setGrupo} opciones={GRUPOS} />
        {grupo === 'compromisos' && <PestanaDeudas />}
        {grupo === 'ahorro' && <PestanaAhorro onNuevoRubro={setNuevoEn} onEditarRubro={setEditando} />}
        {(grupo === 'ingreso' || grupo === 'operativo') && cats.map(cat => {
          const todos = estado.rubros.filter(r => r.categoria_id === cat.id);
          const abierta = abiertas.has(cat.id);
          const rubros = todos.filter(r => abierta || retener.has(r.id) || rubroVisible(estado, r, periodoId) || (pagos.get(r.id)?.real ?? 0) > 0 || (recibidos.get(r.id)?.real ?? 0) > 0);
          const ocultos = todos.length - rubros.length;
          const Icono = iconoCategoria(cat);
          const plan = fila.porCategoria[cat.id] ?? 0;
          const f = cat.seccion !== 'ingreso' ? pvr.filas.find(x => x.id === cat.id) : undefined;
          const entro = cat.seccion === 'ingreso' ? (recibido.get(cat.nombre) ?? 0) : 0;
          return (
            <Tarjeta
              key={cat.id}
              ancha
              titulo={
                <span className="flex items-center gap-2">
                  <span data-cat={colorCategoria(cat.nombre, estado.categorias)} className="grid size-8 shrink-0 place-items-center rounded-xl bg-surface-2 text-ink-2"><Icono className="size-4" /></span>
                  {cat.nombre}
                  {cat.control && <Insignia tono={cat.control === 'Flexible' ? 'accent' : 'neutro'}>{cat.control}</Insignia>}
                </span>
              }
              subtitulo={f && f.plan === 0 && f.real > 0
                ? <span className="font-semibold text-neg-text">Gastado {cop(f.real)} · sin presupuesto</span>
                : f && f.fueraDelPlan > 0 ? <span className="font-semibold text-neg-text">−{cop(f.fueraDelPlan)} de más este mes</span>
                : undefined}
              accion={
                <span className="flex items-center gap-1">
                  {rubros.length === 0 && <span className="text-[14px] font-bold whitespace-nowrap tabular-nums">{cop(fila.porCategoria[cat.id] ?? 0)}</span>}
                  <button type="button" onClick={() => setCategoria({ abierta: true, cat })} aria-label={`Opciones de la categoría ${cat.nombre}`}
                    className="foco -mr-2 grid size-9 place-items-center rounded-full text-muted hover:bg-surface-2 hover:text-ink">
                    <Ellipsis className="size-[18px]" />
                  </button>
                </span>
              }
            >
              {rubros.length > 0 ? (
                <>
                  <ResumenAgenda plan={plan} hecho={f ? f.enPlan : entro} falta={f ? f.pendiente : Math.max(0, plan - entro)} ingreso={cat.seccion === 'ingreso'} />
                  {agruparAgenda(estado, rubros, periodoId, cat.seccion === 'ingreso' ? 'ingreso' : 'egreso',
                    r => (f ? pagos.get(r.id) : cat.seccion === 'ingreso' ? recibidos.get(r.id) : undefined)).map(g => (
                    <section key={g.clave} className="mt-4" aria-label={g.titulo}>
                      <h3 className="flex items-baseline justify-between gap-2 px-0.5 text-[11px] font-extrabold tracking-[0.08em] text-muted uppercase">
                        {g.titulo}
                        <span className="text-[12px] font-bold tracking-normal text-ink-2 normal-case tabular-nums">{copCorto(g.total)}</span>
                      </h3>
                      <ul className="mt-1.5 -mx-1.5 flex flex-col divide-y divide-line rounded-[18px] bg-panel px-2.5 shadow-card sm:mx-0 sm:px-3">
                        {g.items.map(({ r, pago }) => (
                          <FilaAgenda key={r.id} rubro={r} periodoId={periodoId} onMas={() => setEditando(r)} pago={pago}
                            tipo={cat.seccion === 'ingreso' ? 'ingreso' : 'egreso'} categoria={cat.nombre}
                            onCambio={() => !r.recurrente && setRetener(s => new Set(s).add(r.id))}
                            detalle={!r.recurrente ? <MesesDelRubro rubro={r} /> : undefined} />
                        ))}
                      </ul>
                    </section>
                  ))}
                </>
              ) : (
                <p className="text-[13px] text-muted">{todos.length ? `Nada presupuestado para ${fila.periodo.etiqueta} en esta categoría.` : 'Sin rubros todavía.'}</p>
              )}
              {cat.seccion === 'ingreso' && <IngresosRegistrados categoria={cat.nombre} />}
              {f && <GastosExtra f={f} mes={fila.periodo.etiqueta} className="mt-3" />}
              <div className="mt-3 flex flex-wrap gap-2">
                <PastillaSuave icono={Plus} tono="neutro" onClick={() => setNuevoEn(cat)}>Agregar rubro</PastillaSuave>
                {(ocultos > 0 || abierta) && (
                  <button type="button" onClick={() => alternar(cat.id)} aria-expanded={abierta}
                    className="foco inline-flex h-9 items-center gap-1 rounded-full px-3 text-[13px] font-semibold text-muted hover:text-ink">
                    <ChevronDown className={cx('size-4 transition', abierta && 'rotate-180')} />
                    {abierta ? 'Ocultar los de otros meses' : `${ocultos} de otros meses`}
                  </button>
                )}
              </div>
            </Tarjeta>
          );
        })}
        {grupo !== 'ahorro' && (
          <button type="button" onClick={() => setCategoria({ abierta: true, cat: null })}
            className="foco flex h-14 items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-line text-[14px] font-semibold text-muted transition hover:border-ink hover:text-ink">
            <FolderPlus className="size-5" /> Nueva categoría de {grupo === 'compromisos' ? 'deudas o eventos' : g.titulo.toLowerCase()}
          </button>
        )}
      </div>

      <HojaRubro rubro={editando} onCerrar={() => setEditando(null)} />
      <HojaNuevoRubro categoria={nuevoEn} onCerrar={() => setNuevoEn(null)} />
      <HojaCategoria categoria={categoria.cat} abierta={categoria.abierta} secciones={g.secciones}
        onCerrar={() => setCategoria(c => ({ ...c, abierta: false }))} />
    </div>
  );
}

const SECCIONES_COPIA: { valor: Seccion; etiqueta: string; ayuda: string; porDefecto: boolean }[] = [
  { valor: 'ingreso', etiqueta: 'Ingresos', ayuda: 'Sueldos y otros ingresos', porDefecto: true },
  { valor: 'operativo', etiqueta: 'Gastos del hogar', ayuda: 'Vivienda, mercado, transporte, suscripciones…', porDefecto: true },
  { valor: 'ahorro', etiqueta: 'Ahorro y metas', ayuda: 'Aportes mensuales', porDefecto: true },
  { valor: 'deuda', etiqueta: 'Pagos de deudas', ayuda: 'Ojo: duplica el pago si ya está programado en el otro mes', porDefecto: false },
  { valor: 'evento', etiqueta: 'Viajes y eventos', ayuda: 'Ojo: son gastos de una sola vez', porDefecto: false },
];

/** Copia los valores de otro mes al mes seleccionado, por secciones. */
function HojaCopiarMes({ abierta, onCerrar, desdeSugerido }: { abierta: boolean; onCerrar: () => void; desdeSugerido?: string }) {
  const { estado, filas, periodoId, copiarMes, avisar } = useDatos();
  const [desde, setDesde] = useState('');
  const [secciones, setSecciones] = useState<Seccion[]>([]);
  useEffect(() => {
    if (!abierta) return;
    setDesde(desdeSugerido ?? '');
    setSecciones(SECCIONES_COPIA.filter(s => s.porDefecto).map(s => s.valor));
  }, [abierta, desdeSugerido]);
  const destino = estado.periodos.find(p => p.id === periodoId);
  const origen = filas.find(f => f.periodo.id === desde);
  const totalDe = (s: Seccion) => !origen ? 0 : s === 'ingreso' ? origen.ingresos : s === 'operativo' ? origen.operativo : s === 'ahorro' ? origen.ahorro : s === 'deuda' ? origen.deudas : origen.eventos;

  return (
    <Hoja
      abierta={abierta}
      onCerrar={onCerrar}
      titulo={`Copiar a ${destino?.etiqueta ?? ''}`}
      subtitulo="Reemplaza los valores de este mes en las secciones elegidas"
      pie={
        <BotonAcento className="w-full" disabled={!desde || !secciones.length} onClick={async () => {
          try {
            await copiarMes(desde, periodoId, secciones);
            avisar(`${destino?.etiqueta} cargado con los valores de ${origen?.periodo.etiqueta}`);
            onCerrar();
          } catch { /* aviso ya mostrado */ }
        }}>
          <Copy /> Copiar
        </BotonAcento>
      }
    >
      <div className="flex flex-col gap-4">
        <Campo etiqueta="Copiar desde" htmlFor="cp-desde">
          <Selector id="cp-desde" value={desde} onChange={e => setDesde(e.target.value)}>
            <option value="">Elige un mes…</option>
            {estado.periodos.filter(p => p.id !== periodoId).map(p => <option key={p.id} value={p.id}>{p.etiqueta}</option>)}
          </Selector>
        </Campo>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1.5 text-[12px] font-semibold text-muted">Qué copiar</legend>
          {SECCIONES_COPIA.map(s => {
            const marcada = secciones.includes(s.valor);
            return (
              <label key={s.valor} className={cx('flex cursor-pointer items-start gap-3 rounded-2xl border p-3 transition', marcada ? 'border-accent bg-accent-soft' : 'border-line')}>
                <input type="checkbox" checked={marcada} className="mt-0.5 size-5 shrink-0 accent-[var(--accent-fill)]"
                  onChange={e => setSecciones(xs => e.target.checked ? [...xs, s.valor] : xs.filter(x => x !== s.valor))} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="text-[14px] font-semibold">{s.etiqueta}</span>
                    <span className="text-[13px] font-semibold tabular-nums">{cop(totalDe(s.valor))}</span>
                  </span>
                  <span className={cx('block text-[12px]', s.porDefecto ? 'text-muted' : 'text-warn-text')}>{s.ayuda}</span>
                </span>
              </label>
            );
          })}
        </fieldset>
        <p className="flex items-start gap-2 text-[12px] text-muted">
          <CalendarDays className="mt-px size-3.5 shrink-0" />
          Los rubros de solo algunos meses (primas, bonos, ingresos temporales) no se copian.
        </p>
      </div>
    </Hoja>
  );
}

const SECCIONES_VACIAR: { valor: Seccion; etiqueta: string; ayuda: string; porDefecto: boolean; aviso?: boolean }[] = [
  { valor: 'operativo', etiqueta: 'Gastos del hogar', ayuda: 'Vivienda, mercado, transporte, suscripciones…', porDefecto: true },
  { valor: 'ahorro', etiqueta: 'Ahorro y metas', ayuda: 'Aportes del mes a las metas', porDefecto: true },
  { valor: 'ingreso', etiqueta: 'Ingresos', ayuda: 'Sueldos y otros ingresos del mes', porDefecto: false },
  { valor: 'deuda', etiqueta: 'Pagos de deudas', ayuda: 'Ojo: sin el pago, la deuda sigue creciendo desde este mes', porDefecto: false, aviso: true },
  { valor: 'evento', etiqueta: 'Viajes y eventos', ayuda: 'Lo programado para este mes', porDefecto: false },
];

/** Deja en $ 0 el mes seleccionado (por secciones) para volver a organizarlo. */
function HojaVaciarMes({ abierta, onCerrar }: { abierta: boolean; onCerrar: () => void }) {
  const { fila, vaciarMes, avisar } = useDatos();
  const [secciones, setSecciones] = useState<Seccion[]>([]);
  const [guardando, setGuardando] = useState(false);
  useEffect(() => {
    if (abierta) setSecciones(SECCIONES_VACIAR.filter(s => s.porDefecto).map(s => s.valor));
  }, [abierta]);
  if (!fila) return null;
  const totalDe = (s: Seccion) => s === 'ingreso' ? fila.ingresos : s === 'operativo' ? fila.operativo : s === 'ahorro' ? fila.ahorro : s === 'deuda' ? fila.deudas : fila.eventos;

  return (
    <Hoja
      abierta={abierta}
      onCerrar={onCerrar}
      titulo={`Dejar ${fila.periodo.etiqueta} en $ 0`}
      subtitulo="Para organizar el mes desde cero. Los rubros se quedan, solo sus valores pasan a $ 0"
      pie={
        <BotonAcento className="w-full" disabled={!secciones.length || guardando} onClick={async () => {
          setGuardando(true);
          try {
            await vaciarMes(fila.periodo.id, secciones);
            avisar(`${fila.periodo.etiqueta} quedó en $ 0 en lo elegido`);
            onCerrar();
          } catch { /* aviso ya mostrado */ } finally { setGuardando(false); }
        }}>
          <Eraser /> {guardando ? 'Dejando en $ 0…' : 'Dejar en $ 0'}
        </BotonAcento>
      }
    >
      <div className="flex flex-col gap-4">
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1.5 text-[12px] font-semibold text-muted">Qué dejar en $ 0</legend>
          {SECCIONES_VACIAR.map(s => {
            const marcada = secciones.includes(s.valor);
            return (
              <label key={s.valor} className={cx('flex cursor-pointer items-start gap-3 rounded-2xl border p-3 transition', marcada ? 'border-accent bg-accent-soft' : 'border-line')}>
                <input type="checkbox" checked={marcada} className="mt-0.5 size-5 shrink-0 accent-[var(--accent-fill)]"
                  onChange={e => setSecciones(xs => e.target.checked ? [...xs, s.valor] : xs.filter(x => x !== s.valor))} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="text-[14px] font-semibold">{s.etiqueta}</span>
                    <span className="text-[13px] font-semibold tabular-nums">{cop(totalDe(s.valor))}</span>
                  </span>
                  <span className={cx('block text-[12px]', s.aviso ? 'text-warn-text' : 'text-muted')}>{s.ayuda}</span>
                </span>
              </label>
            );
          })}
        </fieldset>
        <p className="flex items-start gap-2 text-[12px] text-muted">
          <CalendarDays className="mt-px size-3.5 shrink-0" />
          Solo cambia {fila.periodo.etiqueta}: los demás meses y los movimientos registrados no se tocan. Las deudas en dólares (calculadas con la TRM) se quedan como están.
        </p>
      </div>
    </Hoja>
  );
}

/** "↑ $420 mil vs Dic": verde si el cambio es bueno (más ingresos o ahorro, menos gastos), rojo si es malo. */
function VsMesAnterior({ valor, antes, mes, subirEsBueno }: { valor: number; antes: number; mes: string; subirEsBueno: boolean }) {
  const dif = Math.round(valor - antes);
  const corto = mes.split(' ')[0];
  if (!dif) return <span className="flex items-center gap-1 text-muted"><Equal className="size-3.5 shrink-0" /> Igual que {corto}</span>;
  const sube = dif > 0;
  const bueno = sube === subirEsBueno;
  const pctCambio = antes > 0 ? Math.round((Math.abs(dif) / antes) * 100) : null;
  const Flecha = sube ? TrendingUp : TrendingDown;
  return (
    <span className={cx('flex items-center gap-1', bueno ? 'text-pos-text' : 'text-neg-text')}
      title={`${sube ? 'Sube' : 'Baja'} ${cop(Math.abs(dif))} frente a ${mes}${pctCambio !== null ? ` (${pctCambio} %)` : ''}`}>
      <Flecha className="size-3.5 shrink-0" aria-hidden />
      <span className="truncate">{sube ? '+' : '−'}{copCorto(Math.abs(dif))}{pctCambio !== null && pctCambio < 1000 ? ` · ${pctCambio} %` : ''} <span className="font-medium text-muted">vs {corto}</span></span>
    </span>
  );
}

/* ---------------- Agenda de la categoría ----------------
   Los fijos se agrupan por su día de pago (vencidos, esta semana, más adelante), luego lo pagado y aparte los
   flexibles (o los ingresos diarios), que se van gastando o recibiendo de a poco. */

/** Presupuesto · Pagado · Falta de la categoría en el mes. */
function ResumenAgenda({ plan, hecho, falta, ingreso }: { plan: number; hecho: number; falta: number; ingreso: boolean }) {
  const caja = 'min-w-0 rounded-[14px] bg-panel px-2.5 py-2 shadow-card';
  return (
    <div className="-mx-1.5 grid grid-cols-3 gap-1.5 sm:mx-0">
      <div className={caja}><p className="text-[11px] font-semibold text-muted">Presupuesto</p><p className="truncate text-[14px] font-extrabold tabular-nums">{copCorto(plan)}</p></div>
      <div className={caja}><p className="text-[11px] font-semibold text-muted">{ingreso ? 'Recibido' : 'Pagado'}</p><p className={cx('truncate text-[14px] font-extrabold tabular-nums', hecho > 0 && 'text-pos-text')}>{copCorto(hecho)}</p></div>
      <div className={caja}><p className="text-[11px] font-semibold text-muted">Falta</p><p className="truncate text-[14px] font-extrabold tabular-nums">{copCorto(falta)}</p></div>
    </div>
  );
}

const TONO_TILE = {
  ok: 'bg-pos-soft text-pos-text', vencido: 'bg-neg-soft text-neg-text', hoy: 'bg-warn-soft text-warn-text',
  normal: 'bg-surface text-ink', vacio: 'bg-surface text-muted',
} as const;

/** Recuadro de 44 px a la izquierda de cada rubro: el día de pago, ✓ si ya está, o el % gastado. */
function TileAgenda({ tono, children, etiqueta }: { tono: keyof typeof TONO_TILE; children: React.ReactNode; etiqueta: string }) {
  return (
    <span className={cx('grid size-9 shrink-0 place-items-center rounded-xl text-[13px] font-extrabold tabular-nums', TONO_TILE[tono])} title={etiqueta} aria-label={etiqueta} role="img">
      {children}
    </span>
  );
}

type GrupoAgenda = { clave: string; titulo: string; total: number; items: { r: Rubro; pago?: ItemPlanReal }[] };

function agruparAgenda(e: Estado, rubros: Rubro[], periodoId: string, tipo: 'ingreso' | 'egreso', pagoDe: (r: Rubro) => ItemPlanReal | undefined): GrupoAgenda[] {
  const ingreso = tipo === 'ingreso';
  const hoy = hoyISO();
  const actual = hoy.startsWith(periodoId);
  const pasado = periodoId < hoy.slice(0, 7);
  const [a, m] = periodoId.split('-').map(Number);
  const ultimo = new Date(a, m, 0).getDate();
  const hoyDia = Number(hoy.slice(8, 10));
  const orden = ['vencidos', 'semana', 'adelante', 'porpagar', 'sinfecha', 'pagados', 'flexibles'] as const;
  const titulos: Record<(typeof orden)[number], string> = {
    vencidos: ingreso ? 'Atrasados' : 'Vencidos', semana: 'Esta semana', adelante: 'Más adelante',
    porpagar: pasado ? (ingreso ? 'No llegaron' : 'Sin pagar') : ingreso ? 'Por recibir' : 'Por pagar',
    sinfecha: 'Sin fecha', pagados: ingreso ? 'Recibidos' : 'Pagados', flexibles: ingreso ? 'Diarios · llegan de a poco' : 'Flexibles · se gastan de a poco',
  };
  const grupos = new Map<string, GrupoAgenda['items']>();
  const dia = (r: Rubro) => (r.dia_pago ? Math.min(r.dia_pago, ultimo) : 99);
  for (const r of [...rubros].sort((x, y) => dia(x) - dia(y))) {
    const pago = pagoDe(r);
    const flexible = ingreso ? (r.por_dia ?? 0) > 0 : !!pago && esFlexible(e, r);
    const listo = !!pago && ((pago.plan > 0 && pago.pendiente === 0) || (pago.plan === 0 && pago.real > 0));
    let clave: (typeof orden)[number];
    if (flexible) clave = 'flexibles';
    else if (listo) clave = 'pagados';
    else if (r.dia_pago) {
      const faltan = dia(r) - hoyDia;
      clave = !actual ? 'porpagar' : faltan < 0 ? 'vencidos' : faltan <= 6 ? 'semana' : 'adelante';
    } else clave = actual ? 'sinfecha' : 'porpagar';
    grupos.set(clave, [...(grupos.get(clave) ?? []), { r, pago }]);
  }
  return orden.filter(k => grupos.has(k)).map(k => ({
    clave: k, titulo: titulos[k], items: grupos.get(k)!,
    total: grupos.get(k)!.reduce((s, x) => s + valorCelda(e, x.r, periodoId), 0),
  }));
}

function Cifra({ etiqueta, valor, clase }: { etiqueta: string; valor: string; clase?: string }) {
  return (
    <div className="min-w-0">
      <p className="text-[12px] text-muted">{etiqueta}</p>
      <p className={cx('truncate text-[17px] font-bold tracking-tight', clase)}>{valor}</p>
    </div>
  );
}
function MiniCifra({ etiqueta, valor }: { etiqueta: string; valor: number }) {
  return (
    <div className="min-w-0">
      <p className="text-muted">{etiqueta}</p>
      <p className="truncate font-semibold tabular-nums">{cop(valor)}</p>
    </div>
  );
}

/** Valor del rubro en el mes: campo editable, o el valor calculado si la celda es automática.
 *  `compacto` (agenda): se ve como monto y al tocarlo se vuelve campo; al salir, vuelve a monto. */
function ValorMes({ rubro, periodoId, onCambio, compacto }: { rubro: Rubro; periodoId: string; onCambio?: () => void; compacto?: boolean }) {
  const { estado, setCelda, puedeEditar } = useDatos();
  const [editando, setEditando] = useState(false);
  const celda = estado.valores[claveCelda(rubro.id, periodoId)];
  if (celda?.auto) {
    return <span className={cx('shrink-0 text-right text-[15px] font-semibold tabular-nums', compacto ? 'px-1' : 'w-[136px] sm:w-[160px]')}>{cop(valorCelda(estado, rubro, periodoId))}</span>;
  }
  if (compacto && !editando) {
    const v = celda?.valor ?? 0;
    return (
      <button type="button" onClick={() => puedeEditar && setEditando(true)} disabled={!puedeEditar}
        aria-label={`${rubro.nombre}: ${cop(v)} en el mes. Tocar para cambiar`} title="Tocar para cambiar el valor del mes"
        className="foco relative h-9 shrink-0 rounded-xl px-1.5 text-right text-[14px] font-extrabold whitespace-nowrap tabular-nums transition after:absolute after:-inset-y-1.5 after:inset-x-0 enabled:hover:bg-surface-2 disabled:cursor-default">
        {v ? copCorto(v) : <span className="font-semibold text-muted">$0</span>}
      </button>
    );
  }
  if (compacto) {
    return (
      <EntradaDinero
        aria-label={`${rubro.nombre}, valor del mes`}
        className="w-[120px] shrink-0 [&_input]:h-10"
        valor={celda?.valor ?? 0}
        onValor={v => { onCambio?.(); setCelda(rubro.id, periodoId, v); }}
        onBlur={() => setEditando(false)}
        onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }}
        autoFocus
        placeholder="0"
      />
    );
  }
  return (
    <EntradaDinero
      aria-label={`${rubro.nombre}, valor del mes`}
      className="w-[136px] shrink-0 sm:w-[160px]"
      valor={celda?.valor ?? 0}
      onValor={v => { onCambio?.(); setCelda(rubro.id, periodoId, v); }}
      placeholder="0"
    />
  );
}

/** Ingresos de Movimientos de esta categoría en el mes: así se ve lo que de verdad entró. */
function IngresosRegistrados({ categoria }: { categoria: string }) {
  const { estado, periodoId, fila, abrirRegistro, verRecibo } = useDatos();
  const movs = movimientosDe(estado, periodoId).filter(m => m.tipo === 'ingreso' && m.categoria === categoria);
  if (!movs.length) return null;
  return (
    <div className="mt-3 rounded-2xl bg-pos-soft p-3">
      <p className="mb-1 flex items-center gap-1.5 text-[12px] font-semibold text-pos-text">
        <ArrowDownLeft className="size-3.5" /> Registrado en Movimientos · {fila?.periodo.etiqueta}
      </p>
      <ul className="flex flex-col">
        {movs.map(m => (
          <li key={m.id}>
            <button type="button" onClick={() => verRecibo(m.id)}
              className="foco flex min-h-11 w-full items-center justify-between gap-3 rounded-xl px-1 text-left hover:brightness-95">
              <span className="min-w-0">
                <span className="block truncate text-[13px] font-medium text-ink">{m.descripcion}</span>
                <span className="block text-[11px] text-ink-2">{fechaCorta(m.fecha)} · {m.medio}</span>
              </span>
              <span className="shrink-0 text-[13px] font-bold tabular-nums text-pos-text">{conSigno(m.valor, 'ingreso')}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** "Solo en Nov 2026 · Dic 2026 · Ene 2027" para los rubros que no se repiten. */
function MesesDelRubro({ rubro }: { rubro: Rubro }) {
  const { estado } = useDatos();
  const meses = mesesConValor(estado, rubro);
  const txt = meses.length === 0 ? 'Solo algunos meses · aún sin meses con valor'
    : `Solo en ${meses.slice(0, 4).map(p => p.etiqueta).join(' · ')}${meses.length > 4 ? ` y ${meses.length - 4} más` : ''}`;
  return <span className="flex items-center gap-1"><CalendarDays className="size-3 shrink-0" /> {txt}</span>;
}

function BotonMas({ etiqueta, onClick }: { etiqueta: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label={etiqueta}
      className="foco grid size-10 shrink-0 place-items-center rounded-full text-muted transition hover:bg-surface-2 hover:text-ink">
      <Ellipsis className="size-5" />
    </button>
  );
}

/**
 * Fila de la agenda (propuesta C2): a la izquierda el día de pago (rojo si venció, ámbar hoy), ✓ si ya está, el %
 * gastado en los flexibles o, sin día, el logo del comercio; en el medio el nombre (tocarlo abre sus opciones) y su
 * estado en palabras; a la derecha el monto corto (se toca para editar) y el botón Pagar / ✓ Pagado / +.
 */
function FilaAgenda({ rubro, periodoId, onMas, detalle, onCambio, pago, tipo, categoria }: {
  rubro: Rubro; periodoId: string; onMas: () => void; detalle?: React.ReactNode; onCambio?: () => void;
  pago?: ItemPlanReal; tipo: 'egreso' | 'ingreso'; categoria: string;
}) {
  const { estado, puedeEditar, abrirRegistro, auto, ingreso, flexible, diario, listo, marcando, marcar, agregar } =
    useAccionesRubro(rubro, periodoId, pago, tipo, categoria);
  const hoy = hoyISO();
  const [a, m] = periodoId.split('-').map(Number);
  const dia = rubro.dia_pago ? Math.min(rubro.dia_pago, new Date(a, m, 0).getDate()) : null;
  const faltan = dia && hoy.startsWith(periodoId) ? dia - Number(hoy.slice(8, 10)) : null;
  const comercio = rubro.icono ? null : detectarComercio(rubro.nombre);
  const parcial = !!pago && pago.real > 0 && !listo;
  const verbo = ingreso ? 'Llega' : 'Vence';

  // Recuadro: ✓ si ya está; si no, el logo del comercio, el día de pago, el % (flexibles) o el ícono del rubro
  const pct = pago && pago.plan > 0 ? Math.round((pago.real / pago.plan) * 100) : 0;
  const Icono = iconoRubro(rubro, estado.categorias.find(c => c.id === rubro.categoria_id));
  const recuadro = flexible || diario
    ? <TileAgenda tono={pct > 100 ? 'vencido' : 'vacio'} etiqueta={`${pct} % ${ingreso ? 'recibido' : 'gastado'}`}><span className="text-[11px]">{pct}%</span></TileAgenda>
    : listo ? <TileAgenda tono="ok" etiqueta={ingreso ? 'Recibido' : 'Pagado'}><Check className="size-[18px]" strokeWidth={3} /></TileAgenda>
    : dia ? <TileAgenda tono={faltan !== null && faltan < 0 ? 'vencido' : faltan === 0 ? 'hoy' : 'normal'} etiqueta={`Día ${dia}`}>{dia}</TileAgenda>
    : comercio ? <LogoComercio comercio={comercio} tamano="sm" className="size-9! rounded-xl!" />
    : <TileAgenda tono="vacio" etiqueta={rubro.nombre}><Icono className="size-[17px]" /></TileAgenda>;

  // Línea de estado, con palabras
  let estadoTxt: React.ReactNode;
  if (flexible || diario) {
    estadoTxt = pago && pago.real > 0
      ? <>{ingreso ? 'Llegó' : 'Gastado'} {copCorto(pago.real)}{pago.plan > pago.real ? <> · quedan <b className="font-semibold text-ink-2">{copCorto(pago.plan - pago.real)}</b></> : pago.real > pago.plan ? <span className="font-semibold text-neg-text"> · {copCorto(pago.real - pago.plan)} de más</span> : null}</>
      : <span>{ingreso ? 'Aún no llega nada' : 'Sin gastos aún'}</span>;
  } else if (listo) {
    estadoTxt = <span className="font-semibold text-pos-text">{ingreso ? 'Recibido' : 'Pagado'} {pago ? copCorto(pago.real) : ''}</span>;
  } else if (parcial) {
    estadoTxt = <>{ingreso ? 'Llegó' : 'Pagado'} {copCorto(pago!.real)} · faltan <b className="font-semibold text-ink-2">{copCorto(pago!.pendiente)}</b></>;
  } else if (dia) {
    estadoTxt = faltan === null ? <>{verbo} el día {dia}</>
      : faltan < 0 ? <span className="font-semibold text-neg-text">{ingreso ? 'No ha llegado' : 'Venció'} · era el día {dia}</span>
      : faltan === 0 ? <span className="font-semibold text-warn-text">{verbo} hoy</span>
      : <span className={faltan <= 5 ? 'font-semibold text-warn-text' : undefined}>{verbo} en {faltan} {faltan === 1 ? 'día' : 'días'} · día {dia}</span>;
  } else {
    estadoTxt = <>{flexible ? 'Flexible' : 'Fijo'} · sin día de pago</>;
  }


  const pastilla = 'foco relative inline-flex h-[30px] shrink-0 items-center gap-1 rounded-full px-2.5 text-[11px] font-extrabold whitespace-nowrap transition after:absolute after:-inset-1.5 active:scale-[0.96] disabled:opacity-50';
  let accion: React.ReactNode = null;
  if (puedeEditar && pago) {
    if (flexible || diario) {
      accion = <button type="button" onClick={agregar} className={cx(pastilla, 'w-[30px] justify-center bg-surface-2 px-0 text-ink hover:bg-surface-3')} aria-label={`Agregar ${ingreso ? 'ingreso' : 'gasto'} a ${rubro.nombre}`}><Plus className="size-4" strokeWidth={2.6} /></button>;
    } else if (listo) {
      accion = <button type="button" onClick={() => pago.movs.at(-1) && abrirRegistro(pago.movs.at(-1))} className={cx(pastilla, 'bg-pos-soft text-pos-text')} aria-label={`Ver ${ingreso ? 'lo recibido' : 'el pago'} de ${rubro.nombre}`}><Check className="size-3.5" strokeWidth={3} />{ingreso ? 'Recibido' : 'Pagado'}</button>;
    } else if (pago.pendiente > 0) {
      accion = <button type="button" onClick={marcar} disabled={marcando} className={cx(pastilla, 'bg-ink text-on-ink hover:opacity-90')}
        aria-label={parcial ? `${ingreso ? 'Recibir' : 'Pagar'} lo que falta de ${rubro.nombre}: ${cop(pago.pendiente)}` : `Marcar ${rubro.nombre} como ${ingreso ? 'recibido' : 'pagado'}`}>
        {marcando ? '…' : parcial ? 'Resto' : ingreso ? 'Recibir' : 'Pagar'}
      </button>;
    }
  }

  return (
    <li className="flex items-center gap-2.5 py-2.5">
      {recuadro}
      {/* Tocar el nombre abre las opciones del rubro (día de pago, fijo o flexible, nombre, borrar) */}
      <button type="button" onClick={onMas} aria-label={`Opciones de ${rubro.nombre}`}
        className="foco -my-1 min-w-0 flex-1 rounded-xl py-1 text-left">
        <span className="block truncate text-[14px] leading-snug font-bold">{rubro.nombre}</span>
        <span className="mt-0.5 block truncate text-[12px] leading-snug text-muted">{estadoTxt}</span>
        {(flexible || diario) && pago && pago.plan > 0 && (
          <span className="mt-1.5 block h-[5px] overflow-hidden rounded-full bg-surface-2" aria-hidden>
            <span className={cx('block h-full rounded-full', pct > 100 ? 'bg-neg' : 'bg-ink')} style={{ width: `${Math.min(100, pct)}%` }} />
          </span>
        )}
        {auto && <span className="mt-0.5 flex items-center gap-1 text-[11px] text-accent-strong"><Sparkles className="size-3" /> USD × TRM</span>}
        {detalle && <span className="mt-0.5 block truncate text-[11px] text-muted">{detalle}</span>}
      </button>
      <ValorMes rubro={rubro} periodoId={periodoId} onCambio={onCambio} compacto />
      {accion}
    </li>
  );
}

/** Lo que se puede hacer con un rubro en el mes: pagarlo (o lo que falta), agregarle un gasto y cambiarlo de fijo a flexible. */
function useAccionesRubro(rubro: Rubro, periodoId: string, pago: ItemPlanReal | undefined, tipo: 'egreso' | 'ingreso', categoria: string | undefined) {
  const { estado, puedeEditar, registrarMovimiento, borrarMovimiento, avisar, abrirRegistro, actualizarRubro } = useDatos();
  const [marcando, setMarcando] = useState(false);
  const auto = !!estado.valores[claveCelda(rubro.id, periodoId)]?.auto;
  const ingreso = tipo === 'ingreso';
  // Solo los gastos de las listas (con pago) se marcan como fijos o flexibles
  const conControl = !!pago && !!categoria && !ingreso;
  const flexible = conControl && esFlexible(estado, rubro);
  // Ingreso diario: se va agregando lo que llega cada día (no se marca "Recibido" de una vez)
  const diario = ingreso && (rubro.por_dia ?? 0) > 0;
  const listo = !!pago && ((pago.plan > 0 && pago.pendiente === 0) || (pago.plan === 0 && pago.real > 0));
  const hoy = hoyISO();
  // Cuenta en el mes que se está viendo; la fecha es hoy (un pago adelantado) o el día 1 si el mes ya pasó.
  const fecha = hoy.slice(0, 7) <= periodoId ? hoy : `${periodoId}-01`;

  /** Registra en Movimientos lo que falta de este ítem (todo, si no se ha pagado nada), con "Deshacer". */
  async function marcar() {
    if (!pago || !categoria || pago.pendiente <= 0) return;
    const monto = pago.pendiente;
    setMarcando(true);
    try {
      const id = await registrarMovimiento({
        tipo, valor: monto, descripcion: rubro.nombre, categoria, medio: MEDIOS_PAGO[0], fecha, mes: periodoId, tarjeta_id: null, rubro_id: rubro.id,
      });
      avisar(`${rubro.nombre}: ${ingreso ? 'recibido' : 'pagado'} ${cop(monto)}`, id ? {
        etiqueta: 'Deshacer',
        fn: () => { borrarMovimiento(id).then(() => avisar('Listo, se deshizo')).catch(() => {}); },
      } : undefined);
    } catch { /* aviso ya mostrado */ } finally {
      setMarcando(false);
    }
  }

  /** Abre el registro con este ítem elegido, para escribir cuánto se gastó. */
  const agregar = () => categoria && abrirRegistro({ tipo, categoria, rubro_id: rubro.id, descripcion: rubro.nombre, fecha, mes: periodoId });

  /** Cambia el ítem entre fijo y flexible. */
  async function cambiarControl() {
    const nuevo = flexible ? 'fijo' : 'flexible';
    try {
      await actualizarRubro(rubro.id, { control: nuevo });
      avisar(`${rubro.nombre} ahora es ${nuevo}`);
    } catch { /* aviso ya mostrado */ }
  }
  return { estado, puedeEditar, abrirRegistro, auto, ingreso, conControl, flexible, diario, listo, marcando, marcar, agregar, cambiarControl };
}

function FilaRubro({ rubro, periodoId, onMas, detalle, titulo, onCambio, pago, tipo = 'egreso', categoria }: {
  rubro: Rubro; periodoId: string; onMas: () => void; detalle?: React.ReactNode; titulo?: string; onCambio?: () => void;
  /** Lo pagado (o recibido, en ingresos) de este ítem en el mes, según Movimientos */
  pago?: ItemPlanReal;
  tipo?: 'egreso' | 'ingreso';
  /** Categoría con que se registra el pago al marcarlo */
  categoria?: string;
}) {
  const { estado, puedeEditar, abrirRegistro, auto, ingreso, conControl, flexible, diario, listo, marcando, marcar, agregar, cambiarControl } =
    useAccionesRubro(rubro, periodoId, pago, tipo, categoria);

  const boton = 'foco relative inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-full border border-line pr-3 pl-2 text-[12px] font-semibold text-ink-2 transition after:absolute after:-inset-1.5 hover:border-ink hover:text-ink active:scale-[0.97] disabled:opacity-50';
  const botonAgregar = puedeEditar && categoria && (
    <button type="button" onClick={agregar} aria-label={`Agregar ${ingreso ? 'ingreso' : 'egreso'} a ${rubro.nombre}`} className={boton}>
      <Plus className="size-4 text-muted" /> Agregar {ingreso ? 'ingreso' : 'egreso'}
    </button>
  );

  return (
    <li className="flex items-center gap-2 py-2">
      <div className="min-w-0 flex-1">
        <p className="line-clamp-3 text-[14px] leading-snug font-medium">
          {titulo ?? rubro.nombre}
          {conControl && (
            puedeEditar ? (
              <button type="button" onClick={cambiarControl} title="Tocar para cambiar"
                aria-label={`${rubro.nombre} es ${flexible ? 'flexible' : 'fijo'}. Cambiar a ${flexible ? 'fijo' : 'flexible'}`}
                className={cx('foco relative ml-1.5 inline-flex h-5 items-center rounded-full px-1.5 align-[2px] text-[10px] font-semibold after:absolute after:-inset-2.5', flexible ? 'bg-accent-soft text-accent-strong' : 'bg-surface-2 text-ink-2')}>
                {flexible ? 'Flexible' : 'Fijo'}
              </button>
            ) : (
              <span className={cx('ml-1.5 inline-flex h-5 items-center rounded-full px-1.5 align-[2px] text-[10px] font-semibold', flexible ? 'bg-accent-soft text-accent-strong' : 'bg-surface-2 text-ink-2')}>
                {flexible ? 'Flexible' : 'Fijo'}
              </span>
            )
          )}
        </p>
        {auto && (
          <p className="mt-0.5 flex items-center gap-1 text-[11px] text-accent-strong">
            <Sparkles className="size-3" /> Saldo en USD × TRM, menos lo ya pagado
          </p>
        )}
        {detalle && <div className="mt-0.5 text-[12px] leading-snug text-muted">{detalle}</div>}
        {diario && <DetalleDiario rubro={rubro} periodoId={periodoId} />}
        {((conControl && !flexible) || (ingreso && !diario)) && rubro.dia_pago && <DiaDePago dia={rubro.dia_pago} periodoId={periodoId} pagado={listo} ingreso={ingreso} />}
        {pago && (pago.real > 0 || (pago.plan > 0 && puedeEditar && categoria)) && (
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1.5">
            {flexible || diario ? (
              // Flexible o ingreso diario: se va registrando lo que se gasta o llega (puede quedar por debajo o pasarse)
              <>
                {pago.real > 0 && <EstadoPago x={pago} flexible={flexible} tipo={tipo} />}
                {botonAgregar}
              </>
            ) : listo ? (
              // Fijo ya pagado: ver el pago y, si hubo un gasto más, agregarlo
              <>
                <button type="button" onClick={() => pago.movs.at(-1) && abrirRegistro(pago.movs.at(-1))}
                  aria-label={`${ingreso ? 'Ver lo recibido' : 'Ver el pago'} de ${rubro.nombre}`} className="foco rounded-full">
                  <EstadoPago x={pago} tipo={tipo} />
                </button>
                {botonAgregar}
              </>
            ) : (
              // Fijo sin pagar: un toque lo paga completo (o lo que falta)
              <>
                {pago.real > 0 && <EstadoPago x={pago} tipo={tipo} />}
                {puedeEditar && categoria && pago.pendiente > 0 && (
                  <button type="button" onClick={marcar} disabled={marcando}
                    aria-label={pago.real > 0 ? `${ingreso ? 'Recibir' : 'Pagar'} lo que falta de ${rubro.nombre}: ${cop(pago.pendiente)}` : `Marcar ${rubro.nombre} como ${ingreso ? 'recibido' : 'pagado'}`}
                    className={boton}>
                    <Circle className="size-4 text-muted" />
                    {marcando ? 'Un momento…' : pago.real > 0 ? (ingreso ? 'Recibir resto' : 'Pagar resto') : (ingreso ? 'Recibido' : 'Pagado')}
                  </button>
                )}
              </>
            )}
          </div>
        )}
      </div>
      <ValorMes rubro={rubro} periodoId={periodoId} onCambio={onCambio} />
      <BotonMas etiqueta={`Opciones de ${rubro.nombre}`} onClick={onMas} />
    </li>
  );
}

/**
 * "Se paga el día 5" de un ítem fijo (o "Se recibe el día 30" de un ingreso); en el mes en curso, si no se ha
 * pagado o recibido, avisa cuándo vence o si ya pasó la fecha.
 */
function DiaDePago({ dia, periodoId, pagado, ingreso = false }: { dia: number; periodoId: string; pagado: boolean; ingreso?: boolean }) {
  const [a, m] = periodoId.split('-').map(Number);
  const diaReal = Math.min(dia, new Date(a, m, 0).getDate());
  const hoy = hoyISO();
  const faltan = hoy.startsWith(periodoId) ? diaReal - Number(hoy.slice(8, 10)) : null;
  const verbo = ingreso ? 'Se recibe' : 'Se paga';
  let txt = `${verbo} el día ${diaReal}`;
  let tono = 'text-muted';
  if (!pagado && faltan !== null) {
    if (faltan < 0) { txt = ingreso ? `No ha llegado · era el día ${diaReal}` : `Venció el día ${diaReal}`; tono = 'text-neg-text font-semibold'; }
    else if (faltan === 0) { txt = `${verbo} hoy`; tono = 'text-warn-text font-semibold'; }
    else if (faltan <= 5) { txt = `${verbo} en ${faltan} ${faltan === 1 ? 'día' : 'días'} · día ${diaReal}`; tono = 'text-warn-text font-semibold'; }
  }
  return (
    <p className={cx('mt-0.5 flex items-center gap-1 text-[12px] leading-snug', tono)}>
      <CalendarClock className="size-3.5 shrink-0" /> {txt}
    </p>
  );
}

/** "$ 50.000 por día × 22 días (lun a vie)" y, en el mes en curso, lo que debería haber llegado a hoy. */
function DetalleDiario({ rubro, periodoId }: { rubro: Rubro; periodoId: string }) {
  const porDia = rubro.por_dia ?? 0;
  const n = diasDeCobro(periodoId, rubro.dias_cobro);
  const hoy = hoyISO();
  const aHoy = hoy.startsWith(periodoId) ? diasDeCobro(periodoId, rubro.dias_cobro, Number(hoy.slice(8, 10))) : null;
  const corta = DIAS_COBRO.find(d => d.valor === (rubro.dias_cobro ?? 'todos'))?.corta;
  return (
    <p className="mt-0.5 flex flex-wrap items-center gap-x-1 text-[12px] leading-snug text-muted">
      <CalendarDays className="size-3.5 shrink-0" />
      <span>{cop(porDia)} por día × {n} {n === 1 ? 'día' : 'días'} ({corta})</span>
      {aHoy !== null && <span>· a hoy ≈ <b className="font-semibold text-ink-2">{cop(porDia * aHoy)}</b></span>}
    </p>
  );
}

const OPCIONES_LLEGA: { valor: 'mes' | 'dia'; etiqueta: string }[] = [
  { valor: 'mes', etiqueta: 'Por mes' },
  { valor: 'dia', etiqueta: 'Por día' },
];

/** Valor por día y qué días llega un ingreso diario, con el cálculo del mes. */
function CamposDiario({ id, porDia, onPorDia, dias, onDias, periodoId, sobreGris }: {
  id: string; porDia: number; onPorDia: (v: number) => void; dias: DiasCobro; onDias: (v: DiasCobro) => void; periodoId: string; sobreGris?: boolean;
}) {
  const n = diasDeCobro(periodoId, dias);
  return (
    <>
      <Campo etiqueta="Valor por día" htmlFor={id}>
        <EntradaDinero id={id} valor={porDia} onValor={onPorDia} className={sobreGris ? '[&_input]:bg-surface' : undefined} />
      </Campo>
      <Campo etiqueta="¿Qué días llega?">
        <Segmentado etiqueta="Días de cobro" valor={dias} onChange={onDias} opciones={DIAS_COBRO} />
      </Campo>
      <p className="text-[12px] text-ink-2">
        {porDia > 0
          ? <>En {etiquetaMes(periodoId)}: {n} días × {cop(porDia)} ≈ <b className="font-semibold">{cop(Math.round(porDia * n))}</b>. Cada mes se calcula con los días que trae.</>
          : 'Cada mes se calcula con los días que trae: un mes de 31 días suma más que febrero.'}
      </p>
    </>
  );
}

/** Campo opcional del día del mes en que se paga un ítem fijo o se recibe un ingreso (1 a 31). */
function CampoDiaPago({ id, valor, onValor, ingreso = false }: { id: string; valor: string; onValor: (v: string) => void; ingreso?: boolean }) {
  return (
    <Campo etiqueta={ingreso ? 'Día en que se recibe (opcional)' : 'Día de pago (opcional)'} htmlFor={id}
      ayuda={ingreso
        ? 'Día del mes en que llega la plata. Te avisamos cuando se acerque y si pasó sin marcarlo «Recibido».'
        : 'Día del mes en que se paga. Lo ves en el calendario de pagos y te lo recordamos en Inicio 5 días antes (y si se pasó sin marcarlo «Pagado»).'}>
      <Selector id={id} value={valor} onChange={e => onValor(e.target.value)}>
        <option value="">Sin día</option>
        {Array.from({ length: 31 }, (_, i) => <option key={i + 1} value={String(i + 1)}>Día {i + 1}</option>)}
      </Selector>
    </Campo>
  );
}
/** Recordar (o no) este pago en Inicio. Se guarda en este dispositivo: cada persona decide qué le recuerdan. */
function RecordarPago({ rubroId }: { rubroId: number }) {
  const [activo, setActivo] = useState(true);
  useEffect(() => { setActivo(!silenciados().includes(rubroId)); }, [rubroId]);
  return (
    <div className="-mt-1 flex items-center justify-between gap-3 rounded-[18px] bg-surface-2 py-1 pr-1 pl-4">
      <span className="min-w-0">
        <span className="flex items-center gap-1.5 text-[14px] font-semibold"><BellRing className="size-4 shrink-0" /> Recordármelo en Inicio</span>
        <span className="block text-[12px] text-muted">Aviso desde 5 días antes, en este dispositivo</span>
      </span>
      <Interruptor activo={activo} etiqueta="Recordar este pago en Inicio" onCambio={v => { setActivo(v); silenciar(rubroId, !v); }} />
    </div>
  );
}
const diaONulo = (v: string) => (v && Number(v) >= 1 ? Math.min(31, Number(v)) : null);

/* ---------------- Pestaña Deudas: lo que se programa en "Deudas y metas" ---------------- */
function PestanaDeudas() {
  const { estado, periodoId, fila } = useDatos();
  const [deuda, setDeuda] = useState<{ abierta: boolean; rubro: Rubro | null }>({ abierta: false, rubro: null });
  const [evento, setEvento] = useState<{ abierta: boolean; sel: EventoSel }>({ abierta: false, sel: null });
  const deudas = planDeudas(estado, periodoId);
  const eventos = estado.rubros.filter(r => estado.categorias.find(c => c.id === r.categoria_id)?.seccion === 'evento');
  const periodo = estado.periodos.find(p => p.id === periodoId);
  const mesesDe = (r: Rubro) => estado.periodos.filter(p => valorCelda(estado, r, p.id) > 0);

  return (
    <>
      <Tarjeta
        titulo={<span className="flex items-center gap-2"><span className="grid size-8 place-items-center rounded-xl bg-surface-2 text-ink-2"><CreditCard className="size-4" /></span>Pagos de deudas</span>}
        subtitulo={`Lo que se paga en ${periodo?.etiqueta}. El saldo y el plan se definen en Deudas y metas.`}
        accion={<span className="pt-1.5 text-[14px] font-bold whitespace-nowrap tabular-nums">{cop(fila?.deudas ?? 0)}</span>}
      >
        {deudas.length ? (
          <ul className="flex flex-col divide-y divide-line">
            {deudas.map(d => (
              <FilaRubro
                key={d.rubro.id}
                rubro={d.rubro}
                periodoId={periodoId}
                onMas={() => setDeuda({ abierta: true, rubro: d.rubro })}
                detalle={
                  d.liquidada ? (
                    <span className="flex items-center gap-1 font-semibold text-pos-text"><CircleCheck className="size-3.5" /> Liquidada</span>
                  ) : (
                    <>
                      Debe {cop(d.restante)} al cierre del mes
                      {d.faltaProgramar > 0.5 && <span className="font-semibold text-warn-text"> · faltan {cop(d.faltaProgramar)} por programar</span>}
                    </>
                  )
                }
              />
            ))}
          </ul>
        ) : (
          <p className="text-[13px] text-muted">Sin deudas en el plan.</p>
        )}
        <PastillaSuave icono={Plus} className="mt-3" onClick={() => setDeuda({ abierta: true, rubro: null })}>Agregar deuda</PastillaSuave>
      </Tarjeta>

      <Tarjeta
        titulo={<span className="flex items-center gap-2"><span className="grid size-8 place-items-center rounded-xl bg-surface-2 text-ink-2"><Plane className="size-4" /></span>Viajes y eventos</span>}
        subtitulo="Gastos grandes reservados en un mes"
        accion={<span className="pt-1.5 text-[14px] font-bold whitespace-nowrap tabular-nums">{cop(fila?.eventos ?? 0)}</span>}
      >
        {eventos.length ? (
          <ul className="flex flex-col divide-y divide-line">
            {eventos.map(r => {
              const meses = mesesDe(r);
              const mesEditar = meses.some(p => p.id === periodoId) ? periodoId : (meses[0]?.id ?? periodoId);
              return (
                <FilaRubro
                  key={r.id}
                  rubro={r}
                  periodoId={periodoId}
                  onMas={() => setEvento({ abierta: true, sel: { rubro: r, periodoId: mesEditar } })}
                  detalle={meses.length ? meses.map(p => `${p.etiqueta} · ${copCorto(valorCelda(estado, r, p.id))}`).join(' · ') : 'Sin mes asignado'}
                />
              );
            })}
          </ul>
        ) : (
          <p className="text-[13px] text-muted">Sin viajes ni eventos.</p>
        )}
        <PastillaSuave icono={Plus} className="mt-3" onClick={() => setEvento({ abierta: true, sel: null })}>Agregar viaje o evento</PastillaSuave>
      </Tarjeta>

      <EnlacePlan texto="Ver el cronograma completo de deudas" />
      <HojaDeuda deuda={deuda.rubro} abierta={deuda.abierta} onCerrar={() => setDeuda(d => ({ ...d, abierta: false }))} />
      <HojaEvento evento={evento.sel} abierta={evento.abierta} onCerrar={() => setEvento(e => ({ ...e, abierta: false }))} />
    </>
  );
}

/* ---------------- Pestaña Ahorro: aportes de las metas de "Deudas y metas" ---------------- */
function PestanaAhorro({ onNuevoRubro, onEditarRubro }: { onNuevoRubro: (c: Categoria) => void; onEditarRubro: (r: Rubro) => void }) {
  const { estado, filas, fila, periodoId } = useDatos();
  const [meta, setMeta] = useState<{ abierta: boolean; meta: Meta | null }>({ abierta: false, meta: null });
  const metas = calcularMetas(estado, filas, periodoId);
  const periodo = estado.periodos.find(p => p.id === periodoId);
  const idsMetas = new Set(estado.metas.map(m => m.rubro_id).filter(Boolean));
  const otros = estado.rubros.filter(r => estado.categorias.find(c => c.id === r.categoria_id)?.seccion === 'ahorro' && !idsMetas.has(r.id));
  const catAhorro = estado.categorias.find(c => c.seccion === 'ahorro');

  return (
    <>
      <Tarjeta
        titulo={<span className="flex items-center gap-2"><span className="grid size-8 place-items-center rounded-xl bg-surface-2 text-ink-2"><Target className="size-4" /></span>Metas</span>}
        subtitulo={`Aportes de ${periodo?.etiqueta}. El valor y la fecha de cada meta se definen en Deudas y metas.`}
        accion={<span className="pt-1.5 text-[14px] font-bold whitespace-nowrap tabular-nums">{cop(fila?.ahorro ?? 0)}</span>}
      >
        {metas.length ? (
          <ul className="flex flex-col divide-y divide-line">
            {metas.map(m => {
              const rubro = m.meta.modo === 'aportes' ? estado.rubros.find(r => r.id === m.meta.rubro_id) : undefined;
              const estadoMeta = m.pausada ? `En pausa desde ${etiquetaMes(m.pausadaDesde!)}: no se aporta`
                : m.meta.objetivo <= 0 ? 'Define el valor de la meta'
                : m.cumplida ? `Se cumple: ${cop(m.proyectado)} en ${m.etiquetaObjetivo}`
                : `Faltan ${cop(m.falta)}${m.meta.modo === 'aportes' ? ` · sube ${cop(m.aporteSugerido)}/mes` : ''}`;
              const detalle = (
                <>
                  <span>{cop(m.actual)} de {cop(m.meta.objetivo)}</span>
                  <Medidor className="my-1.5" valor={m.pct} tono={m.pausada ? 'ink' : m.cumplida ? 'pos' : 'accent'} etiqueta={`Avance de ${m.meta.nombre}`} />
                  <span className={cx(m.pausada ? 'font-semibold text-ink-2' : m.cumplida ? 'font-semibold text-pos-text' : m.meta.objetivo > 0 ? 'text-warn-text' : '')}>{estadoMeta}</span>
                </>
              );
              const abrir = () => setMeta({ abierta: true, meta: m.meta });
              if (rubro) return <FilaRubro key={m.meta.id} rubro={rubro} titulo={m.meta.nombre} periodoId={periodoId} onMas={abrir} detalle={detalle} />;
              return (
                <li key={m.meta.id} className="flex items-center gap-2 py-2">
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-[14px] leading-snug font-medium">{m.meta.nombre}</p>
                    <div className="mt-0.5 text-[12px] leading-snug text-muted">{detalle}</div>
                  </div>
                  <span className="w-[136px] shrink-0 text-right text-[12px] text-muted sm:w-[160px]">
                    Con lo que sobra<br /><b className="font-semibold text-ink-2">en cuenta {copCorto(fila?.caja ?? 0)}</b>
                  </span>
                  <BotonMas etiqueta={`Opciones de ${m.meta.nombre}`} onClick={abrir} />
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-[13px] text-muted">Sin metas todavía.</p>
        )}
        <PastillaSuave icono={Plus} className="mt-3" onClick={() => setMeta({ abierta: true, meta: null })}>Agregar meta</PastillaSuave>
      </Tarjeta>

      {(otros.length > 0 || catAhorro) && (
        <Tarjeta
          titulo="Otros ahorros"
          subtitulo="Ahorro mensual que no está atado a una meta (ej. inversión, CDT)"
        >
          {otros.length > 0 && (
            <ul className="flex flex-col divide-y divide-line">
              {otros.map(r => <FilaRubro key={r.id} rubro={r} periodoId={periodoId} onMas={() => onEditarRubro(r)} />)}
            </ul>
          )}
          {catAhorro && <PastillaSuave icono={Plus} tono="neutro" className={otros.length ? 'mt-3' : ''} onClick={() => onNuevoRubro(catAhorro)}>Agregar ahorro</PastillaSuave>}
        </Tarjeta>
      )}

      <EnlacePlan texto="Ver todas las metas" />
      <HojaMeta meta={meta.meta} abierta={meta.abierta} onCerrar={() => setMeta(x => ({ ...x, abierta: false }))} />
    </>
  );
}

function EnlacePlan({ texto }: { texto: string }) {
  return (
    <Link href="/plan" className="foco flex items-center justify-between gap-3 rounded-3xl bg-surface px-5 py-4 shadow-card transition hover:bg-surface-2">
      <span className="min-w-0">
        <span className="block text-[14px] font-semibold">{texto}</span>
        <span className="block text-[12px] text-muted">Deudas y metas es donde se crean, se editan y se ve su avance</span>
      </span>
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent-soft text-accent-strong"><ArrowRight className="size-[18px]" /></span>
    </Link>
  );
}

type Frecuencia = 'todos' | 'algunos';
const OPCIONES_CONTROL: { valor: ControlRubro; etiqueta: string }[] = [
  { valor: 'fijo', etiqueta: 'Fijo' },
  { valor: 'flexible', etiqueta: 'Flexible' },
];

const OPCIONES_FRECUENCIA: { valor: Frecuencia; etiqueta: string }[] = [
  { valor: 'todos', etiqueta: 'Todos los meses' },
  { valor: 'algunos', etiqueta: 'Solo algunos meses' },
];

function HojaRubro({ rubro, onCerrar }: { rubro: Rubro | null; onCerrar: () => void }) {
  const { estado, periodoId, setCelda, actualizarRubro, borrarRubro, avisar } = useDatos();
  const [nombre, setNombre] = useState('');
  const [usdTxt, setUsdTxt] = useState('');
  const [frecuencia, setFrecuencia] = useState<Frecuencia>('todos');
  const [meses, setMeses] = useState<string[]>([]);
  const [valorMeses, setValorMeses] = useState(0);
  const [tocado, setTocado] = useState(false);
  const [control, setControl] = useState<ControlRubro>('fijo');
  const [diaTxt, setDiaTxt] = useState('');
  const [llega, setLlega] = useState<'mes' | 'dia'>('mes');
  const [porDia, setPorDia] = useState(0);
  const [dias, setDias] = useState<DiasCobro>('todos');
  useEffect(() => {
    if (!rubro) return;
    setDiaTxt(rubro.dia_pago ? String(rubro.dia_pago) : '');
    setLlega(rubro.por_dia ? 'dia' : 'mes');
    setPorDia(rubro.por_dia ?? 0);
    setDias(rubro.dias_cobro ?? 'todos');
    const conValor = mesesConValor(estado, rubro);
    setNombre(rubro.nombre);
    setUsdTxt(rubro.saldo_usd != null ? String(rubro.saldo_usd) : '');
    setFrecuencia(rubro.recurrente ? 'todos' : 'algunos');
    setMeses(conValor.length ? conValor.map(p => p.id) : [periodoId]);
    setValorMeses(valorCelda(estado, rubro, periodoId) || (conValor[0] ? valorCelda(estado, rubro, conValor[0].id) : 0));
    setTocado(false);
    setControl(esFlexible(estado, rubro) ? 'flexible' : 'fijo');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rubro]);
  if (!rubro) return <Hoja abierta={false} onCerrar={onCerrar} titulo="">{null}</Hoja>;

  const celda = estado.valores[claveCelda(rubro.id, periodoId)];
  const periodo = estado.periodos.find(p => p.id === periodoId);
  const valorMes = valorCelda(estado, rubro, periodoId);
  const seccion = estado.categorias.find(c => c.id === rubro.categoria_id)?.seccion;
  const esDeuda = seccion === 'deuda';
  const esIngreso = seccion === 'ingreso';
  const diario = esIngreso && llega === 'dia';
  const conFrecuencia = (esIngreso && !diario) || seccion === 'operativo' || seccion === 'ahorro';

  return (
    <Hoja
      abierta={!!rubro}
      onCerrar={onCerrar}
      titulo={rubro.nombre}
      subtitulo={`${periodo?.etiqueta} · ${cop(valorMes)}`}
      pie={
        <div className="flex gap-2">
          <BotonSecundario className="px-4 text-neg-text" aria-label="Eliminar rubro" onClick={async () => {
            if (!confirm(`¿Eliminar "${rubro.nombre}" de todos los meses?`)) return;
            await borrarRubro(rubro.id).catch(() => {});
            avisar('Rubro eliminado');
            onCerrar();
          }}><Trash2 /></BotonSecundario>
          <BotonAcento className="flex-1" onClick={async () => {
            const cambios: DatosRubro = {};
            if (nombre.trim() && nombre.trim() !== rubro.nombre) cambios.nombre = nombre.trim();
            if (esDeuda) {
              const usd = usdTxt.trim() === '' ? null : Number(usdTxt.replace(',', '.')) || 0;
              if (usd !== rubro.saldo_usd) cambios.saldo_usd = usd;
            }
            if (seccion === 'operativo' && control !== (esFlexible(estado, rubro) ? 'flexible' : 'fijo')) cambios.control = control;
            if (seccion === 'operativo' || esIngreso) {
              const dia = (esIngreso && !diario) || (seccion === 'operativo' && control === 'fijo') ? diaONulo(diaTxt) : null;
              if (dia !== (rubro.dia_pago ?? null)) cambios.dia_pago = dia;
            }
            if (diario) {
              if (porDia <= 0) return avisar('Escribe el valor por día');
              if (porDia !== rubro.por_dia || dias !== (rubro.dias_cobro ?? 'todos')) {
                // Desde el mes elegido se recalcula con los días de cada mes; los anteriores quedan como estaban
                cambios.por_dia = porDia;
                cambios.dias_cobro = dias;
                if (!rubro.recurrente) cambios.recurrente = true;
                cambios.valores = Object.fromEntries(estado.periodos.map(p => [p.id, p.id >= periodoId ? Math.round(porDia * diasDeCobro(p.id, dias)) : valorCelda(estado, rubro, p.id)]));
                cambios.autos = [];
              }
            } else if (esIngreso && rubro.por_dia) {
              cambios.por_dia = null;
            }
            if (conFrecuencia) {
              const recurrente = frecuencia === 'todos';
              if (recurrente !== rubro.recurrente) cambios.recurrente = recurrente;
              if (!recurrente && tocado) {
                if (!meses.length) return avisar('Elige al menos un mes');
                cambios.valores = Object.fromEntries(estado.periodos.map(p => [p.id, meses.includes(p.id) ? valorMeses : 0]));
                cambios.autos = [];
              }
            }
            if (Object.keys(cambios).length) {
              try { await actualizarRubro(rubro.id, cambios); } catch { return; }
              if (cambios.por_dia) avisar(`${nombre.trim() || rubro.nombre}: recalculado desde ${periodo?.etiqueta}`);
              else if (cambios.recurrente === false || cambios.valores) avisar(`${nombre.trim() || rubro.nombre}: solo en ${meses.length} ${meses.length === 1 ? 'mes' : 'meses'}`);
            }
            onCerrar();
          }}>Guardar</BotonAcento>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        <Campo etiqueta="Nombre del rubro" htmlFor="rb-nombre">
          <Entrada id="rb-nombre" value={nombre} onChange={e => setNombre(e.target.value)} maxLength={120} />
        </Campo>

        {seccion === 'operativo' && (
          <Campo etiqueta="¿Cómo se paga?" ayuda={control === 'fijo'
            ? 'Fijo: se paga completo cada mes (arriendo, internet). Se marca con el botón «Pagado».'
            : 'Flexible: se gasta de a poco y puede quedar por debajo o pasarse (mercado, salidas, clases que solo pagas si vas). Se van agregando los egresos.'}>
            <Segmentado etiqueta="Fijo o flexible" valor={control} onChange={setControl} opciones={OPCIONES_CONTROL} />
          </Campo>
        )}
        {esIngreso && (
          <Campo etiqueta="¿Cómo llega?" ayuda={diario ? 'Para jornales, ventas o propinas: el valor del mes sale de lo que llega por día.' : 'Una suma en el mes (sueldo, arriendo que te pagan).'}>
            <Segmentado etiqueta="Cómo llega" valor={llega} onChange={setLlega} opciones={OPCIONES_LLEGA} />
          </Campo>
        )}
        {((seccion === 'operativo' && control === 'fijo') || (esIngreso && !diario)) && (
          <CampoDiaPago id="rb-dia" valor={diaTxt} onValor={setDiaTxt} ingreso={esIngreso} />
        )}
        {seccion === 'operativo' && control === 'fijo' && diaTxt && <RecordarPago rubroId={rubro.id} />}

        {conFrecuencia && (
          <Campo etiqueta="¿Cada cuánto?" ayuda={frecuencia === 'todos'
            ? 'Aparece en todos los meses y se copia al agregar meses nuevos.'
            : 'Solo aparece en los meses elegidos (primas, bonos, ingresos temporales, pagos anuales).'}>
            <Segmentado etiqueta="Frecuencia" valor={frecuencia} onChange={setFrecuencia} opciones={OPCIONES_FRECUENCIA} />
          </Campo>
        )}

        {diario ? (
          <div className="flex flex-col gap-3 rounded-2xl bg-surface-2 p-4">
            <CamposDiario id="rb-por-dia" porDia={porDia} onPorDia={setPorDia} dias={dias} onDias={setDias} periodoId={periodoId} sobreGris />
            <p className="text-[12px] text-muted">Al guardar se recalcula desde {periodo?.etiqueta}; los meses anteriores no cambian.</p>
          </div>
        ) : conFrecuencia && frecuencia === 'algunos' ? (
          <div className="flex flex-col gap-3 rounded-2xl bg-surface-2 p-4">
            <Campo etiqueta="Valor en cada mes elegido" htmlFor="rb-valor-meses">
              <EntradaDinero id="rb-valor-meses" valor={valorMeses} onValor={v => { setValorMeses(v); setTocado(true); }} className="[&_input]:bg-surface" />
            </Campo>
            <SelectorMeses etiqueta="Meses" sobreGris periodos={estado.periodos} seleccion={meses} onCambio={m => { setMeses(m); setTocado(true); }} />
            <p className="text-[12px] text-muted">
              {meses.length} {meses.length === 1 ? 'mes' : 'meses'} · total {cop(valorMeses * meses.length)}
              {tocado ? ' · los demás meses quedan en $ 0' : ''}
            </p>
          </div>
        ) : (
          <div className="rounded-2xl bg-surface-2 p-4">
            <p className="text-[13px] font-semibold">Repetir valor</p>
            <p className="mt-0.5 text-[12px] text-muted">Copia {cop(valorMes)} a {periodo?.etiqueta} y a todos los meses siguientes.</p>
            <PastillaSuave icono={Copy} className="mt-3" onClick={() => {
              setCelda(rubro.id, periodoId, valorMes, { propagar: true });
              avisar('Valor aplicado a los meses siguientes');
              onCerrar();
            }}>Aplicar a los meses siguientes</PastillaSuave>
          </div>
        )}

        {esDeuda && (
          <div className="rounded-2xl bg-surface-2 p-4">
            <Campo etiqueta="Saldo de la deuda en dólares (opcional)" htmlFor="rb-usd"
              ayuda="Si la deuda es en USD, un mes en modo automático paga el saldo restante con la TRM vigente.">
              <Entrada id="rb-usd" inputMode="decimal" value={usdTxt} onChange={e => setUsdTxt(e.target.value)} placeholder="Ej: 500" />
            </Campo>
            {rubro.saldo_usd != null && (
              <PastillaSuave icono={Sparkles} tono={celda?.auto ? 'neutro' : 'accent'} className="mt-3" onClick={() => {
                setCelda(rubro.id, periodoId, celda?.auto ? valorMes : 0, { auto: !celda?.auto });
                onCerrar();
              }}>
                {celda?.auto ? 'Volver a valor manual este mes' : 'Pagar saldo restante este mes (auto)'}
              </PastillaSuave>
            )}
          </div>
        )}
      </div>
    </Hoja>
  );
}

/** Nombres que se sugieren al agregar un rubro, según la categoría (con logo si es un comercio conocido). */
function sugerenciasRubro(cat: Categoria, existentes: string[]): string[] {
  const n = cat.nombre.toLowerCase();
  const base = cat.seccion === 'ingreso' ? ['Sueldo', 'Prima', 'Bonificación', 'Honorarios', 'Arriendo que me pagan']
    : /suscrip|digital|stream|entreten/.test(n) ? ['Netflix', 'Spotify', 'YouTube Premium', 'Disney+', 'iCloud', 'Prime Video', 'Max', 'Claude', 'ChatGPT']
    : /servicio|obligaci|celular|internet/.test(n) ? ['Internet', 'Luz', 'Agua', 'Gas', 'Celular', 'Claro', 'Movistar', 'Tigo', 'Administración']
    : /aliment|mercado|hogar|comida/.test(n) ? ['Mercado', 'Aseo', 'Almuerzos', 'Café', 'Frutas y verduras', 'Domicilios']
    : /transporte|carro|movilidad|salud/.test(n) ? ['Combustible', 'Taxis', 'Parqueadero', 'SOAT', 'Droguería', 'Medicina prepagada']
    : /vivienda|educaci|casa/.test(n) ? ['Arriendo', 'Administración', 'Colegio', 'Universidad', 'Curso de inglés']
    : /ocio|salida|diversi/.test(n) ? ['Salidas', 'Cine', 'Domicilios', 'Viajes cortos', 'Gimnasio']
    : /ropa|cuidado|personal/.test(n) ? ['Ropa', 'Peluquería', 'Cosméticos', 'Zapatos']
    : ['Arriendo', 'Internet', 'Luz', 'Agua', 'Mercado', 'Celular'];
  const ya = new Set(existentes.map(x => x.toLowerCase()));
  return base.filter(x => !ya.has(x.toLowerCase())).slice(0, 8);
}

const PASOS_RUBRO = ['¿Qué es?', '¿Cuánto?', '¿Cuándo?', 'Revisa y listo'] as const;

/** Agregar rubro paso a paso: qué es → cuánto → cuándo (frecuencia, fijo o flexible, día de pago) → revisar. */
function HojaNuevoRubro({ categoria, onCerrar }: { categoria: Categoria | null; onCerrar: () => void }) {
  const { estado, periodoId, crearRubro, avisar } = useDatos();
  const [paso, setPaso] = useState(0);
  const [nombre, setNombre] = useState('');
  const [frecuencia, setFrecuencia] = useState<Frecuencia>('todos');
  const [valor, setValor] = useState(0);
  const [desde, setDesde] = useState('');
  const [meses, setMeses] = useState<string[]>([]);
  // Fijo o flexible: por defecto, como la lista (Flexible → flexible; Fijo o Semi-fijo → fijo)
  const porDefecto: ControlRubro = categoria?.control === 'Flexible' ? 'flexible' : 'fijo';
  const [control, setControl] = useState<ControlRubro>('fijo');
  const [dia, setDia] = useState<number | null>(null);
  const [llega, setLlega] = useState<'mes' | 'dia'>('mes');
  const [porDia, setPorDia] = useState(0);
  const [dias, setDias] = useState<DiasCobro>('todos');
  const [guardando, setGuardando] = useState(false);
  useEffect(() => {
    if (!categoria) return;
    setPaso(0);
    setNombre('');
    setDia(null);
    setLlega('mes');
    setPorDia(0);
    setDias('todos');
    setControl(categoria.control === 'Flexible' ? 'flexible' : 'fijo');
    setFrecuencia('todos');
    setValor(0);
    setDesde(periodoId);
    setMeses([periodoId]);
  }, [categoria, periodoId]);

  const esIngreso = categoria?.seccion === 'ingreso';
  const operativo = categoria?.seccion === 'operativo';
  const diario = esIngreso && llega === 'dia';
  const conDia = (operativo && control === 'fijo') || (esIngreso && !diario);
  const destino: Periodo[] = diario || frecuencia === 'todos' ? estado.periodos.filter(p => p.id >= desde) : estado.periodos.filter(p => meses.includes(p.id));
  /** Valor de cada mes: el mismo siempre, o (ingreso diario) lo del día × los días de cobro de ese mes. */
  const valorDe = (p: Periodo) => (diario ? Math.round(porDia * diasDeCobro(p.id, dias)) : valor);
  const totalDestino = destino.reduce((s, p) => s + valorDe(p), 0);
  const sugerencias = categoria ? sugerenciasRubro(categoria, estado.rubros.filter(r => r.categoria_id === categoria.id).map(r => r.nombre)) : [];
  const etiquetaDesde = estado.periodos.find(p => p.id === desde)?.etiqueta ?? '';

  /** Qué falta para pasar al siguiente paso (o nada). */
  const falta = paso === 0 ? (!nombre.trim() ? 'Escribe el nombre' : null)
    : paso === 1 ? (diario && porDia <= 0 ? 'Escribe el valor por día' : null)
    : paso === 2 ? (!diario && frecuencia === 'algunos' && !meses.length ? 'Elige al menos un mes' : null)
    : null;

  async function crear() {
    if (!categoria) return;
    setGuardando(true);
    try {
      await crearRubro({
        categoria_id: categoria.id,
        nombre: nombre.trim(),
        recurrente: diario || frecuencia === 'todos',
        valores: Object.fromEntries(destino.map(p => [p.id, valorDe(p)])),
        ...(diario ? { por_dia: porDia, dias_cobro: dias } : {}),
        // Solo se guarda si es distinto al de la lista: así sigue a la lista si esta cambia
        ...(operativo && control !== porDefecto ? { control } : {}),
        ...(conDia && dia ? { dia_pago: dia } : {}),
      });
      avisar(diario || frecuencia === 'todos' ? `${nombre.trim()} agregado` : `${nombre.trim()} agregado en ${destino.length} ${destino.length === 1 ? 'mes' : 'meses'}`);
      onCerrar();
    } catch { /* aviso ya mostrado */ } finally {
      setGuardando(false);
    }
  }

  const siguiente = () => {
    if (falta) return avisar(falta);
    if (paso < PASOS_RUBRO.length - 1) setPaso(paso + 1);
    else crear();
  };

  // Tarjetas grandes de elección (fijo/flexible, cómo llega, cada cuánto)
  const opcion = (activa: boolean) => cx('foco flex min-h-[64px] flex-col items-start justify-center rounded-2xl px-3.5 py-2.5 text-left transition active:scale-[0.98]',
    activa ? 'bg-panel shadow-[inset_0_0_0_2px_var(--ink)]' : 'bg-surface hover:bg-surface-2');

  return (
    <Hoja
      abierta={!!categoria}
      onCerrar={onCerrar}
      titulo="Agregar rubro"
      subtitulo={categoria ? `En ${categoria.nombre}` : undefined}
      pie={
        <div className="flex gap-2">
          {paso > 0 && <BotonSecundario onClick={() => setPaso(paso - 1)} aria-label="Paso anterior" className="px-4"><ChevronLeft /></BotonSecundario>}
          <BotonAcento className="min-w-0 flex-1" onClick={siguiente} disabled={guardando}>
            {paso < PASOS_RUBRO.length - 1 ? 'Siguiente' : guardando ? 'Agregando…' : 'Agregar rubro'}
          </BotonAcento>
        </div>
      }
    >
      {/* Progreso */}
      <div className="mb-4 flex items-center gap-1.5" aria-label={`Paso ${paso + 1} de ${PASOS_RUBRO.length}: ${PASOS_RUBRO[paso]}`}>
        {PASOS_RUBRO.map((p, i) => (
          <span key={p} className={cx('h-1.5 flex-1 rounded-full transition-colors duration-300', i <= paso ? 'bg-ink' : 'bg-surface-2')} aria-hidden />
        ))}
      </div>
      <p className="text-[22px] font-extrabold tracking-tight" aria-live="polite">{PASOS_RUBRO[paso]}</p>

      {paso === 0 && (
        <div key="p0" className="paso-entra-der mt-3 flex flex-col gap-4">
          <Campo etiqueta="Nombre" htmlFor="nr-nombre">
            <Entrada id="nr-nombre" autoFocus value={nombre} onChange={e => setNombre(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); siguiente(); } }}
              placeholder={esIngreso ? 'Ej: Prima de junio' : 'Ej: Netflix'} maxLength={120} />
          </Campo>
          {sugerencias.length > 0 && (
            <div>
              <p className="mb-2 text-[12px] font-semibold text-muted">Ideas para {categoria?.nombre}</p>
              <div className="flex flex-wrap gap-1.5">
                {sugerencias.map(s => {
                  const c = detectarComercio(s);
                  const on = nombre === s;
                  return (
                    <button key={s} type="button" onClick={() => setNombre(s)} aria-pressed={on}
                      className={cx('foco inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold transition active:scale-[0.97]',
                        on ? 'bg-ink text-on-ink' : 'bg-surface text-ink-2 hover:bg-surface-2')}>
                      {c && <LogoComercio comercio={c} tamano="xs" />}{s}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          {esIngreso && (
            <div>
              <p className="mb-2 text-[12px] font-semibold text-muted">¿Cómo llega?</p>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={() => setLlega('mes')} aria-pressed={llega === 'mes'} className={opcion(llega === 'mes')}>
                  <span className="text-[14px] font-bold">Una suma al mes</span><span className="text-[12px] text-muted">Sueldo, arriendo que te pagan</span>
                </button>
                <button type="button" onClick={() => setLlega('dia')} aria-pressed={llega === 'dia'} className={opcion(llega === 'dia')}>
                  <span className="text-[14px] font-bold">Por día</span><span className="text-[12px] text-muted">Jornales, ventas, propinas</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {paso === 1 && (
        <div key="p1" className="paso-entra-der mt-1">
          {diario ? (
            <div className="mt-3 flex flex-col gap-4">
              <CamposDiario id="nr-por-dia" porDia={porDia} onPorDia={setPorDia} dias={dias} onDias={setDias} periodoId={desde || periodoId} />
            </div>
          ) : (
            <>
              <p className="text-[13px] text-muted">{frecuencia === 'todos' ? 'Valor de cada mes' : 'Valor en cada mes elegido'} · puedes dejarlo en $ 0 y llenarlo después</p>
              <TecladoMonto valor={valor} onValor={setValor} tono={esIngreso ? 'pos' : 'ink'} etiqueta={`Valor de ${nombre || 'el rubro'}`} />
            </>
          )}
        </div>
      )}

      {paso === 2 && (
        <div key="p2" className="paso-entra-der mt-3 flex flex-col gap-5">
          {operativo && (
            <div>
              <p className="mb-2 text-[12px] font-semibold text-muted">¿Cómo se paga?</p>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={() => setControl('fijo')} aria-pressed={control === 'fijo'} className={opcion(control === 'fijo')}>
                  <span className="text-[14px] font-bold">Fijo</span><span className="text-[12px] text-muted">Completo cada mes: arriendo, internet</span>
                </button>
                <button type="button" onClick={() => setControl('flexible')} aria-pressed={control === 'flexible'} className={opcion(control === 'flexible')}>
                  <span className="text-[14px] font-bold">Flexible</span><span className="text-[12px] text-muted">De a poco: mercado, salidas</span>
                </button>
              </div>
            </div>
          )}
          {!diario && (
            <div>
              <p className="mb-2 text-[12px] font-semibold text-muted">¿Cada cuánto?</p>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={() => setFrecuencia('todos')} aria-pressed={frecuencia === 'todos'} className={opcion(frecuencia === 'todos')}>
                  <span className="text-[14px] font-bold">Todos los meses</span><span className="text-[12px] text-muted">Se copia a los meses nuevos</span>
                </button>
                <button type="button" onClick={() => setFrecuencia('algunos')} aria-pressed={frecuencia === 'algunos'} className={opcion(frecuencia === 'algunos')}>
                  <span className="text-[14px] font-bold">Algunos meses</span><span className="text-[12px] text-muted">Primas, pagos anuales</span>
                </button>
              </div>
            </div>
          )}
          {diario || frecuencia === 'todos' ? (
            <Campo etiqueta="Desde" htmlFor="nr-desde">
              <Selector id="nr-desde" value={desde} onChange={e => setDesde(e.target.value)}>
                {estado.periodos.map(p => <option key={p.id} value={p.id}>{p.etiqueta}</option>)}
              </Selector>
            </Campo>
          ) : (
            <Campo etiqueta="¿En qué meses?" ayuda="En los demás meses no aparece en el presupuesto.">
              <SelectorMeses etiqueta="Meses del rubro" periodos={estado.periodos} seleccion={meses} onCambio={setMeses} />
            </Campo>
          )}
          {conDia && (
            <div>
              <p className="mb-1 text-[12px] font-semibold text-muted">{esIngreso ? 'Día en que llega (opcional)' : 'Día de pago (opcional)'}</p>
              <p className="mb-2 text-[12px] text-muted">Lo ves en el calendario de pagos y te lo recordamos en Inicio.</p>
              <div className="grid grid-cols-7 gap-1" role="radiogroup" aria-label={esIngreso ? 'Día en que llega' : 'Día de pago'}>
                {Array.from({ length: 31 }, (_, i) => i + 1).map(d => (
                  <button key={d} type="button" role="radio" aria-checked={dia === d} onClick={() => setDia(dia === d ? null : d)}
                    className={cx('foco h-10 rounded-xl text-[14px] font-bold tabular-nums transition', dia === d ? 'bg-ink text-on-ink' : 'bg-surface hover:bg-surface-2')}>
                    {d}
                  </button>
                ))}
                <button type="button" role="radio" aria-checked={dia === null} onClick={() => setDia(null)}
                  className={cx('foco col-span-4 h-10 rounded-xl text-[13px] font-bold transition', dia === null ? 'bg-ink text-on-ink' : 'bg-surface hover:bg-surface-2')}>
                  Sin día
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {paso === 3 && categoria && (
        <div key="p3" className="paso-entra-der mt-3">
          <div className="rounded-[20px] bg-surface p-4 text-center">
            <p className="text-[12px] font-semibold text-muted">{esIngreso ? 'Ingreso' : 'Gasto'} en {categoria.nombre}</p>
            <p className="mt-1 text-[18px] font-extrabold">{nombre.trim()}</p>
            <p className={cx('mt-1 text-[32px] leading-tight font-semibold tracking-[-0.04em] tabular-nums', esIngreso ? 'text-pos-text' : 'text-ink')}>
              {diario ? cop(porDia) : cop(valor)}<span className="text-[14px] font-semibold tracking-normal text-muted">{diario ? ' por día' : ' al mes'}</span>
            </p>
          </div>
          <dl className="mt-3 rounded-[20px] bg-surface px-4">
            {[
              ['Cada cuánto', diario ? `Por día · ${DIAS_COBRO.find(d => d.valor === dias)?.corta ?? ''}` : frecuencia === 'todos' ? `Todos los meses desde ${etiquetaDesde}` : `${destino.length} ${destino.length === 1 ? 'mes' : 'meses'}: ${destino.slice(0, 3).map(p => p.etiqueta).join(', ')}${destino.length > 3 ? '…' : ''}`],
              ...(operativo ? [['Cómo se paga', control === 'fijo' ? 'Fijo' : 'Flexible']] : []),
              ...(conDia ? [[esIngreso ? 'Llega' : 'Se paga', dia ? `El día ${dia}` : 'Sin día']] : []),
              ['En el plan', totalDestino > 0 ? `${cop(totalDestino)} en ${destino.length} ${destino.length === 1 ? 'mes' : 'meses'}` : 'En $ 0 por ahora'],
            ].map(([t, v]) => (
              <div key={t} className="flex items-baseline justify-between gap-3 border-t border-line py-3 first:border-t-0">
                <dt className="text-[13px] text-muted">{t}</dt>
                <dd className="text-right text-[14px] font-bold">{v}</dd>
              </div>
            ))}
          </dl>
          <button type="button" onClick={() => setPaso(0)} className="foco mt-2 inline-flex min-h-10 items-center rounded-full px-1 text-[13px] font-semibold text-ink-2 hover:text-ink">
            Cambiar algo
          </button>
        </div>
      )}
    </Hoja>
  );
}

/** Crear, renombrar o borrar una categoría del grupo visible. */
function HojaCategoria({ categoria, abierta, secciones, onCerrar }: {
  categoria: Categoria | null; abierta: boolean; secciones: Seccion[]; onCerrar: () => void;
}) {
  const { estado, guardarCategoria, borrarCategoria, avisar } = useDatos();
  const [nombre, setNombre] = useState('');
  const [seccion, setSeccion] = useState<Seccion>('operativo');
  const [control, setControl] = useState('');
  const [icono, setIcono] = useState<string | null>(null);
  useEffect(() => {
    if (!abierta) return;
    setNombre(categoria?.nombre ?? '');
    setSeccion(categoria?.seccion ?? secciones[0]);
    setControl(categoria?.control ?? (secciones[0] === 'operativo' ? 'Fijo' : ''));
    setIcono(categoria?.icono ?? null);
  }, [abierta, categoria, secciones]);
  const nRubros = categoria ? estado.rubros.filter(r => r.categoria_id === categoria.id).length : 0;

  return (
    <Hoja
      abierta={abierta}
      onCerrar={onCerrar}
      titulo={categoria ? 'Editar categoría' : 'Nueva categoría'}
      subtitulo={categoria ? `${nRubros} ${nRubros === 1 ? 'rubro' : 'rubros'}` : 'Agrupa rubros parecidos: ej. Mascotas, Hijos, Salud'}
      pie={
        <div className="flex gap-2">
          {categoria && (
            <BotonSecundario className="px-4 text-neg-text" aria-label="Eliminar categoría" onClick={async () => {
              if (!confirm(`¿Eliminar "${categoria.nombre}"${nRubros ? ` y sus ${nRubros} rubros de todos los meses` : ''}?`)) return;
              await borrarCategoria(categoria.id).catch(() => {});
              avisar('Categoría eliminada');
              onCerrar();
            }}><Trash2 /></BotonSecundario>
          )}
          <BotonAcento type="submit" form="form-categoria" className="flex-1">{categoria ? 'Guardar' : 'Crear categoría'}</BotonAcento>
        </div>
      }
    >
      <form id="form-categoria" className="flex flex-col gap-4" onSubmit={async e => {
        e.preventDefault();
        if (!nombre.trim()) return avisar('Escribe el nombre');
        try {
          await guardarCategoria(categoria
            ? { id: categoria.id, nombre: nombre.trim(), control: control || null, icono }
            : { nombre: nombre.trim(), seccion, control: seccion === 'operativo' ? control || null : null, icono });
          avisar(categoria ? 'Categoría actualizada' : 'Categoría creada');
          onCerrar();
        } catch { /* aviso ya mostrado */ }
      }}>
        <Campo etiqueta="Nombre" htmlFor="cat-nombre">
          <Entrada id="cat-nombre" value={nombre} onChange={e => setNombre(e.target.value)} maxLength={80} autoFocus={!categoria} />
        </Campo>
        <SelectorIcono valor={icono} onCambio={setIcono} nombre={nombre} respaldo="package" />
        {!categoria && secciones.length > 1 && (
          <Campo etiqueta="Tipo" htmlFor="cat-seccion">
            <Selector id="cat-seccion" value={seccion} onChange={e => setSeccion(e.target.value as Seccion)}>
              {secciones.map(s => <option key={s} value={s}>{NOMBRE_SECCION[s]}</option>)}
            </Selector>
          </Campo>
        )}
        {(categoria?.seccion ?? seccion) === 'operativo' && (
          <Campo etiqueta="Tipo de control" ayuda="Flexible = gastos que se pueden recortar para ahorrar">
            <Segmentado etiqueta="Tipo de control" valor={control || 'Fijo'} onChange={setControl}
              opciones={CONTROLES.map(c => ({ valor: c, etiqueta: c }))} />
          </Campo>
        )}
      </form>
    </Hoja>
  );
}

/* ---------------- Vista de tabla (escritorio) ---------------- */
function TablaCompleta() {
  const { estado, filas, periodoId, setPeriodoId } = useDatos();
  const filasTotal = (etiqueta: string, valores: number[], clase = '', signo = false) => (
    <tr className={clase}>
      <th scope="row" className="sticky left-0 z-10 bg-inherit px-4 py-2.5 text-left text-[13px] font-semibold whitespace-nowrap">{etiqueta}</th>
      {valores.map((v, i) => (
        <td key={i} className={cx('px-2 py-2.5 text-right text-[13px] font-semibold whitespace-nowrap tabular-nums', v < 0 && 'text-neg-text')}>
          {signo ? delta(v) : cifra(v)}
        </td>
      ))}
    </tr>
  );

  return (
    <Tarjeta sinPadding className="mt-4 overflow-hidden">
      <div className="max-h-[calc(100dvh-220px)] overflow-auto">
        <table className="w-full border-separate border-spacing-0 text-[13px]">
          <thead className="sticky top-0 z-20">
            <tr className="bg-surface">
              <th className="sticky left-0 z-30 min-w-[240px] border-b border-line bg-surface px-4 py-3 text-left text-[12px] font-semibold text-muted">Rubro</th>
              {estado.periodos.map(p => (
                <th key={p.id} className="border-b border-line px-1 py-2">
                  <button type="button" onClick={() => setPeriodoId(p.id)}
                    className={cx('foco w-full rounded-xl px-2 py-1 text-right', p.id === periodoId ? 'bg-accent-soft text-ink ring-1 ring-accent' : 'hover:bg-surface-2')}>
                    <span className="block text-[12px] font-semibold whitespace-nowrap">{p.etiqueta}</span>
                    <span className={cx('block text-[10px] font-medium whitespace-nowrap', p.id === periodoId ? 'text-accent-strong' : 'text-muted')}>Sueldo {diaSueldo(p.cobro)}</span>
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {GRUPOS.map(g => {
              const cats = estado.categorias.filter(c => g.secciones.includes(c.seccion));
              return [
                <tr key={`g-${g.valor}`} className="bg-surface-2">
                  <th colSpan={estado.periodos.length + 1} className="sticky left-0 bg-surface-2 px-4 py-2 text-left text-[12px] font-bold">
                    {g.etiqueta}
                  </th>
                </tr>,
                ...cats.flatMap(cat =>
                  estado.rubros.filter(r => r.categoria_id === cat.id).map(r => (
                    <tr key={r.id} className="bg-surface hover:bg-surface-2/60">
                      <th scope="row" className="sticky left-0 z-10 border-b border-line bg-inherit px-4 py-1 text-left font-normal">
                        <span className="block max-w-[260px] truncate font-medium">{r.nombre}</span>
                        <span className="block text-[11px] text-muted">{cat.nombre}</span>
                      </th>
                      {estado.periodos.map(p => (
                        <td key={p.id} className={cx('border-b border-line px-1 py-1', p.id === periodoId && 'bg-accent-soft/50')}>
                          <CeldaTabla rubro={r} periodoId={p.id} />
                        </td>
                      ))}
                    </tr>
                  )),
                ),
              ];
            })}
          </tbody>
          <tfoot className="sticky bottom-0 z-20">
            {filasTotal('Total ingresos', filas.map(f => f.ingresos), 'bg-surface text-pos-text')}
            {filasTotal('Total egresos', filas.map(f => f.egresos), 'bg-surface')}
            {filasTotal('Sobra o falta en el mes', filas.map(f => f.flujo), 'bg-surface', true)}
            {filasTotal('En la cuenta al cierre', filas.map(f => f.caja), 'bg-ink text-on-ink')}
          </tfoot>
        </table>
      </div>
    </Tarjeta>
  );
}

function CeldaTabla({ rubro, periodoId }: { rubro: Rubro; periodoId: string }) {
  const { estado, setCelda } = useDatos();
  const celda = estado.valores[claveCelda(rubro.id, periodoId)];
  const [txt, setTxt] = useState(celda?.valor ? numero(celda.valor) : '');
  useEffect(() => {
    setTxt(t => (Number(t.replace(/\D/g, '')) === Math.round(celda?.valor ?? 0) ? t : celda?.valor ? numero(celda.valor) : ''));
  }, [celda?.valor]);
  if (celda?.auto) {
    return (
      <span title="Automático: saldo USD × TRM menos lo ya pagado" className="flex h-9 items-center justify-end gap-1 px-2 font-semibold whitespace-nowrap text-accent-strong tabular-nums">
        <Sparkles className="size-3" />{cifra(valorCelda(estado, rubro, periodoId))}
      </span>
    );
  }
  return (
    <input
      inputMode="numeric"
      aria-label={`${rubro.nombre} ${periodoId}`}
      value={txt}
      placeholder="0"
      onFocus={e => e.target.select()}
      onChange={e => {
        const n = Number(e.target.value.replace(/\D/g, '')) || 0;
        setTxt(n ? numero(n) : '');
        setCelda(rubro.id, periodoId, n);
      }}
      className={cx(
        'foco h-9 w-[104px] rounded-lg bg-transparent px-2 text-right tabular-nums transition hover:bg-surface-2 focus:bg-surface',
        !celda?.valor && 'text-muted',
      )}
    />
  );
}

/* ---------------- Meses del plan ---------------- */
function MesesDelPlan() {
  const { estado, agregarPeriodo, quitarPeriodo, setPeriodoId, setConfig, avisar } = useDatos();
  const primero = estado.periodos[0], ultimo = estado.periodos.at(-1);
  const antes = primero ? mesAnterior(primero.id) : '';
  const despues = ultimo ? mesSiguiente(ultimo.id) : '';
  const quitar = async (cual: 'primero' | 'ultimo') => {
    const p = cual === 'primero' ? primero : ultimo;
    if (!p || !confirm(`¿Quitar ${p.etiqueta} y sus valores del plan?`)) return;
    await quitarPeriodo(cual).catch(() => {});
  };
  return (
    <Tarjeta className="mt-5" titulo="Meses del plan" subtitulo={`${estado.periodos.length} meses · de ${primero?.etiqueta} a ${ultimo?.etiqueta}`}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <p className="mb-2 text-[12px] font-semibold text-muted">Al inicio</p>
          <div className="flex flex-wrap gap-2">
            <PastillaSuave icono={CalendarPlus} onClick={async () => {
              try { await agregarPeriodo('anterior'); } catch { return; }
              setPeriodoId(antes);
              avisar(`${etiquetaMes(antes)} agregado en $ 0: llena sus valores`);
            }}>Agregar {etiquetaMes(antes)}</PastillaSuave>
            <PastillaSuave icono={CalendarMinus} tono="neutro" onClick={() => quitar('primero')}>Quitar {primero?.etiqueta}</PastillaSuave>
          </div>
        </div>
        <div>
          <p className="mb-2 text-[12px] font-semibold text-muted">Al final</p>
          <div className="flex flex-wrap gap-2">
            <PastillaSuave icono={CalendarPlus} onClick={async () => {
              try { await agregarPeriodo('siguiente'); } catch { return; }
              avisar(`${etiquetaMes(despues)} agregado con lo que se repite de ${ultimo?.etiqueta}`);
            }}>Agregar {etiquetaMes(despues)}</PastillaSuave>
            <PastillaSuave icono={CalendarMinus} tono="neutro" onClick={() => quitar('ultimo')}>Quitar {ultimo?.etiqueta}</PastillaSuave>
          </div>
        </div>
      </div>
      <p className="mt-3 text-[12px] text-muted">
        Un mes al inicio (como el mes en curso) empieza en $ 0. Un mes al final copia lo que se repite cada mes y sigue las cuotas
        de las deudas con saldo; los viajes, eventos y rubros de solo algunos meses no se copian.
      </p>
      <div className="mt-4 border-t border-line pt-4 sm:max-w-sm">
        <Campo etiqueta={`Saldo en cuenta al empezar ${primero?.etiqueta ?? 'el plan'}`} htmlFor="saldo-inicial"
          ayuda="Lo que ya tienen ahorrado o disponible. Se suma a la plata en cuenta de todos los meses.">
          <EntradaDinero id="saldo-inicial" valor={estado.config.saldo_inicial || 0} onValor={v => setConfig({ saldo_inicial: v })} />
        </Campo>
      </div>
    </Tarjeta>
  );
}
