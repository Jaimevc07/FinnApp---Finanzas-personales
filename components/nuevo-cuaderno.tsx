'use client';
// Crear un cuaderno paso a paso, una pantalla por decisión: para qué es → nombre → ícono → cómo empieza → meses → confirmar.
// Un cuaderno de negocio solo pide nombre e ícono: nace con sus categorías y con plan sin fecha de fin.
// Pantalla completa (dialog nativo: atrapa el foco y Esc retrocede o cierra), con progreso y transiciones de lado.
import { CalendarDays, Check, ChevronLeft, House, Infinity as Infinito, LayoutGrid, Sparkles, SquareDashed, Store, Wand2, X, type LucideIcon } from 'lucide-react';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { PALETA } from '@/lib/colores';
import { claveIcono, GRUPOS_ICONOS, opcionIcono } from '@/lib/iconos';
import { etiquetaMes, mesActual, mesAnterior, mesSiguiente } from '@/lib/meses';
import semilla from '@/lib/semilla.json';
import type { TipoCuaderno } from '@/lib/tipos';
import { Aurora } from './aurora';
import { PERMISOS } from './cuenta';
import { cx } from './ui/botones';

type Inicio = 'lienzo' | 'blanco' | 'ejemplo';
type Paso = 'tipo' | 'nombre' | 'icono' | 'inicio' | 'meses' | 'listo';

const SUGERENCIAS: Record<TipoCuaderno, string[]> = {
  hogar: ['Hogar', 'Finanzas personales', 'Viaje', 'Ahorros', 'Pareja'],
  negocio: ['Cafetería', 'Comidas rápidas', 'Tienda', 'Panadería', 'Restaurante'],
};
const TIPOS: { valor: TipoCuaderno; titulo: string; texto: string; icono: LucideIcon }[] = [
  { valor: 'hogar', titulo: 'Hogar o personal', icono: House,
    texto: 'Presupuesto del mes, gastos, deudas, metas de ahorro y listas de compras.' },
  { valor: 'negocio', titulo: 'Negocio', icono: Store,
    texto: 'Para un local pequeño: productos, pedidos con pago, carta por QR y los gastos del negocio.' },
];
const INICIOS: { valor: Inicio; titulo: string; texto: string; icono: LucideIcon }[] = [
  { valor: 'lienzo', titulo: 'Lienzo en blanco', icono: SquareDashed,
    texto: 'Nada creado: ni categorías ni ítems. Lo armas a tu manera desde cero.' },
  { valor: 'blanco', titulo: 'Con categorías', icono: LayoutGrid,
    texto: 'Las categorías del hogar listas (vivienda, mercado, transporte…) y todo en $ 0.' },
  { valor: 'ejemplo', titulo: 'Con datos de ejemplo', icono: Sparkles,
    texto: 'Un presupuesto de ejemplo completo, para ver cómo funciona y ajustarlo.' },
];
/** Meses que dura el plan; 0 = indefinido (mes a mes, se agregan solos) */
const DURACIONES = [6, 12, 18, 24];
const sumarMeses = (id: string, n: number) => { let x = id; for (let i = 0; i < n; i++) x = mesSiguiente(x); return x; };

export function AsistenteNuevoCuaderno({ abierta, onCerrar, onCreado, indice }: {
  abierta: boolean; onCerrar: () => void; onCreado: (id: number) => void;
  /** Posición que tendrá el cuaderno en la lista: define su color (el mismo que tendrá en Tus cuadernos) */
  indice: number;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const hoy = mesActual();
  const [paso, setPaso] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const [tipo, setTipo] = useState<TipoCuaderno>('hogar');
  const [nombre, setNombre] = useState('');
  const [icono, setIcono] = useState<string | null>(null);
  const [inicio, setInicio] = useState<Inicio>('lienzo');
  const [desde, setDesde] = useState(hoy);
  const [meses, setMeses] = useState(0);
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (abierta && !d.open) {
      setPaso(0); setDir(1); setTipo('hogar'); setNombre(''); setIcono(null); setInicio('lienzo'); setDesde(mesActual()); setMeses(0); setError(''); setEnviando(false);
      d.showModal();
    }
    if (!abierta && d.open) d.close();
  }, [abierta]);

  const negocio = tipo === 'negocio';
  const pasos: Paso[] = ['tipo', 'nombre', 'icono', ...(negocio ? [] : ['inicio' as const, ...(inicio === 'ejemplo' ? [] : ['meses' as const])]), 'listo'];
  const actual = pasos[Math.min(paso, pasos.length - 1)];
  const color = PALETA[indice % PALETA.length];
  const opcion = opcionIcono(claveIcono(icono, nombre, negocio ? 'store' : 'book-open'));
  const Icono = opcion?.icono ?? Sparkles;
  const hasta = meses > 0 ? sumarMeses(desde, meses - 1) : null;
  const rangoEjemplo = `${semilla.periodos[0].etiqueta} – ${semilla.periodos.at(-1)!.etiqueta}`;

  const ir = (d: 1 | -1) => { setDir(d); setError(''); setPaso(p => p + d); };
  const atras = () => (paso === 0 ? onCerrar() : ir(-1));

  async function continuar(e: React.FormEvent) {
    e.preventDefault();
    if (actual === 'nombre' && !nombre.trim()) return setError('Escribe el nombre del cuaderno');
    if (actual !== 'listo') return ir(1);
    setEnviando(true);
    setError('');
    const r = await fetch('/api/cuadernos', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nombre: nombre.trim(), icono, tipo, ...(!negocio && { inicio, ...(inicio !== 'ejemplo' && { desde, meses }) }) }),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { setError(d.error || 'No se pudo crear el cuaderno'); setEnviando(false); return; }
    onCreado(d.id);
  }

  return (
    <dialog ref={ref} className="asistente" aria-label="Nuevo cuaderno"
      onCancel={e => { e.preventDefault(); if (!enviando) atras(); }} onClose={() => { if (abierta) onCerrar(); }}>
      {abierta && (
        <div className="relative mx-auto flex min-h-dvh w-full max-w-[560px] flex-col px-5 pt-[max(env(safe-area-inset-top),16px)]">
          <Aurora />
          {/* Arriba: atrás (o cerrar en el primer paso) y el progreso */}
          <header className="flex items-center gap-3 py-2">
            <button type="button" onClick={atras} disabled={enviando} aria-label={paso === 0 ? 'Cerrar' : 'Paso anterior'}
              className="foco grid size-11 shrink-0 place-items-center rounded-full border border-line bg-surface text-ink transition hover:bg-surface-2 active:scale-[0.96]">
              {paso === 0 ? <X className="size-[18px]" /> : <ChevronLeft className="size-5" />}
            </button>
            <div className="flex flex-1 gap-1.5" role="progressbar" aria-valuemin={1} aria-valuemax={pasos.length} aria-valuenow={paso + 1}
              aria-label={`Paso ${paso + 1} de ${pasos.length}`}>
              {pasos.map((p, i) => (
                <span key={p} className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-3">
                  <span className={cx('block h-full rounded-full bg-[linear-gradient(90deg,var(--accent),var(--sec))] transition-[width] duration-500 ease-out', i <= paso ? 'w-full' : 'w-0')} />
                </span>
              ))}
            </div>
            <span className="w-11 shrink-0 text-right text-[12px] font-semibold text-muted tabular-nums">{paso + 1}/{pasos.length}</span>
          </header>

          <form onSubmit={continuar} className="flex flex-1 flex-col">
            <div key={actual} className={cx('flex-1 pt-8 pb-6 lg:pt-14', dir > 0 ? 'paso-entra-der' : 'paso-entra-izq')}>
              {actual === 'tipo' && (
                <>
                  <Titulo titulo="¿Para qué es?" texto="Cada tipo trae sus propias pantallas. No se puede cambiar después." />
                  <div role="radiogroup" aria-label="Tipo de cuaderno" className="mt-6 flex flex-col gap-3">
                    {TIPOS.map(o => {
                      const on = tipo === o.valor;
                      return (
                        <button key={o.valor} type="button" role="radio" aria-checked={on} onClick={() => setTipo(o.valor)}
                          className={cx('foco flex w-full items-start gap-4 rounded-3xl border-2 p-4 text-left transition active:scale-[0.99]',
                            on ? 'border-accent bg-accent-soft' : 'border-transparent bg-surface shadow-card hover:border-line')}>
                          <span className={cx('grid size-12 shrink-0 place-items-center rounded-2xl transition', on ? 'bg-surface text-accent-strong' : 'bg-surface-2 text-ink-2')}>
                            <o.icono className="size-6" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-[16px] font-bold tracking-tight">{o.titulo}</span>
                            <span className="mt-0.5 block text-[13px] text-muted">{o.texto}</span>
                          </span>
                          <span className={cx('mt-1 grid size-6 shrink-0 place-items-center rounded-full border-2 transition',
                            on ? 'border-accent bg-accent text-white' : 'border-line')} aria-hidden>
                            {on && <Check className="size-3.5" strokeWidth={3} />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}

              {actual === 'nombre' && (
                <>
                  <Titulo titulo={negocio ? '¿Cómo se llama el negocio?' : '¿Cómo se va a llamar?'}
                    texto={negocio ? 'El nombre del local. Aparece en los recibos y en la carta; puedes cambiarlo después.' : 'Un nombre que diga para qué es. Puedes cambiarlo después.'} />
                  <input value={nombre} onChange={e => setNombre(e.target.value)} maxLength={60} autoFocus aria-label="Nombre del cuaderno"
                    placeholder={negocio ? 'Ej: Perros El Paisa' : 'Ej: Hogar'}
                    className="mt-6 h-16 w-full rounded-2xl border-2 border-line bg-surface px-5 text-[22px] font-bold tracking-tight outline-none transition placeholder:font-semibold placeholder:text-muted/60 focus:border-accent" />
                  <div className="mt-4 flex flex-wrap gap-2">
                    {SUGERENCIAS[tipo].map(s => (
                      <button key={s} type="button" onClick={() => setNombre(s)}
                        className={cx('foco h-10 rounded-full px-4 text-[13px] font-semibold transition active:scale-[0.97]',
                          nombre === s ? 'bg-accent-soft text-accent-strong ring-2 ring-accent' : 'bg-surface text-ink-2 shadow-card hover:text-ink')}>
                        {s}
                      </button>
                    ))}
                  </div>
                </>
              )}

              {actual === 'icono' && (
                <>
                  <Titulo titulo="Elige un ícono" texto="Así lo reconoces de un vistazo entre tus cuadernos." />
                  <div className="mt-6 flex items-center gap-4">
                    <span className="tapa-color grano relative grid size-20 shrink-0 place-items-center rounded-3xl shadow-card"
                      style={{ '--c': `var(--cat-${color}-text)` } as CSSProperties}>
                      <Icono key={opcion?.clave} className="size-9 animate-[girar-tema_320ms_ease-out]" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[18px] font-bold tracking-tight">{nombre.trim()}</p>
                      <p className="text-[13px] text-muted">{icono ? opcion?.nombre : `Automático · ${opcion?.nombre ?? 'Libro'}`}</p>
                      {icono && (
                        <button type="button" onClick={() => setIcono(null)} className="foco mt-1 inline-flex h-9 items-center gap-1.5 rounded-full px-1 text-[12px] font-semibold text-accent-strong">
                          <Wand2 className="size-3.5" /> Volver al automático
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="mt-6 flex flex-col gap-4">
                    {GRUPOS_ICONOS.map(g => (
                      <div key={g.titulo} role="group" aria-label={g.titulo}>
                        <p className="mb-2 text-[12px] font-semibold text-muted">{g.titulo}</p>
                        <div className="grid grid-cols-[repeat(auto-fill,minmax(48px,1fr))] gap-2">
                          {g.opciones.map(op => {
                            const elegido = op.clave === icono;
                            return (
                              <button key={op.clave} type="button" aria-pressed={elegido} aria-label={op.nombre} title={op.nombre} onClick={() => setIcono(op.clave)}
                                className={cx('foco grid h-12 place-items-center rounded-2xl transition active:scale-[0.94]',
                                  elegido ? 'bg-accent-soft text-accent-strong ring-2 ring-accent' : 'bg-surface text-ink-2 shadow-card hover:text-ink')}>
                                <op.icono className="size-5" strokeWidth={1.9} />
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {actual === 'inicio' && (
                <>
                  <Titulo titulo="¿Cómo quieres empezar?" texto="Elige con qué viene el cuaderno. Todo se puede cambiar después." />
                  <div role="radiogroup" aria-label="Cómo empieza" className="mt-6 flex flex-col gap-3">
                    {INICIOS.map(o => {
                      const on = inicio === o.valor;
                      return (
                        <button key={o.valor} type="button" role="radio" aria-checked={on} onClick={() => setInicio(o.valor)}
                          className={cx('foco flex w-full items-start gap-4 rounded-3xl border-2 p-4 text-left transition active:scale-[0.99]',
                            on ? 'border-accent bg-accent-soft' : 'border-transparent bg-surface shadow-card hover:border-line')}>
                          <span className={cx('grid size-12 shrink-0 place-items-center rounded-2xl transition', on ? 'bg-surface text-accent-strong' : 'bg-surface-2 text-ink-2')}>
                            <o.icono className="size-6" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-[16px] font-bold tracking-tight">{o.titulo}</span>
                            <span className="mt-0.5 block text-[13px] text-muted">{o.texto}</span>
                          </span>
                          <span className={cx('mt-1 grid size-6 shrink-0 place-items-center rounded-full border-2 transition',
                            on ? 'border-accent bg-accent text-white' : 'border-line')} aria-hidden>
                            {on && <Check className="size-3.5" strokeWidth={3} />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}

              {actual === 'meses' && (
                <>
                  <Titulo titulo="¿Qué meses cubre el plan?" texto="Desde qué mes arranca y cuánto dura. Si solo quieres llevar tus gastos mes a mes, déjalo indefinido." />
                  <p className="mt-6 mb-2 text-[12px] font-semibold text-muted">Empieza en</p>
                  <div className="grid grid-cols-3 gap-2">
                    {[mesAnterior(hoy), hoy, ...[1, 2, 3, 4].map(n => sumarMeses(hoy, n))].map(m => {
                      const on = desde === m;
                      return (
                        <button key={m} type="button" aria-pressed={on} onClick={() => setDesde(m)}
                          className={cx('foco flex min-h-16 flex-col items-center justify-center rounded-2xl px-2 text-center transition active:scale-[0.97]',
                            on ? 'bg-accent-soft ring-2 ring-accent' : 'bg-surface shadow-card hover:bg-surface-2')}>
                          <span className={cx('text-[15px] font-bold', on && 'text-accent-strong')}>{etiquetaMes(m)}</span>
                          <span className="text-[11px] text-muted">{m === hoy ? 'Este mes' : m === mesSiguiente(hoy) ? 'El próximo' : m < hoy ? 'El anterior' : ' '}</span>
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-6 mb-2 text-[12px] font-semibold text-muted">Dura</p>
                  {/* Indefinido primero y por defecto: para quien solo registra gastos mes a mes, sin armar un presupuesto */}
                  <button type="button" aria-pressed={meses === 0} onClick={() => setMeses(0)}
                    className={cx('foco mb-2 flex w-full items-center gap-3 rounded-2xl p-3.5 text-left transition active:scale-[0.99]',
                      meses === 0 ? 'bg-accent-soft ring-2 ring-accent' : 'bg-surface shadow-card hover:bg-surface-2')}>
                    <span className={cx('grid size-10 shrink-0 place-items-center rounded-xl', meses === 0 ? 'bg-surface text-accent-strong' : 'bg-surface-2 text-ink-2')}>
                      <Infinito className="size-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={cx('block text-[15px] font-bold', meses === 0 && 'text-accent-strong')}>Indefinido</span>
                      <span className="block text-[12px] text-muted">Mes a mes, sin fecha de fin: cada mes nuevo se agrega solo</span>
                    </span>
                  </button>
                  <div className="grid grid-cols-4 gap-2">
                    {DURACIONES.map(n => (
                      <button key={n} type="button" aria-pressed={meses === n} onClick={() => setMeses(n)}
                        className={cx('foco h-14 rounded-2xl text-[15px] font-bold transition active:scale-[0.97]',
                          meses === n ? 'bg-accent-soft text-accent-strong ring-2 ring-accent' : 'bg-surface shadow-card hover:bg-surface-2')}>
                        {n} <span className="text-[11px] font-semibold text-muted">meses</span>
                      </button>
                    ))}
                  </div>
                  <p className="mt-5 flex items-center gap-2 rounded-2xl bg-surface p-4 text-[13px] text-ink-2 shadow-card">
                    <CalendarDays className="size-4 shrink-0 text-accent-strong" />
                    {hasta
                      ? <span>De <b className="font-semibold text-ink">{etiquetaMes(desde)}</b> a <b className="font-semibold text-ink">{etiquetaMes(hasta)}</b> · {meses} meses</span>
                      : <span>Desde <b className="font-semibold text-ink">{etiquetaMes(desde)}</b>, sin fecha de fin</span>}
                  </p>
                </>
              )}

              {actual === 'listo' && (
                <>
                  <Titulo titulo="Todo listo" texto="Revisa cómo queda y créalo." />
                  {/* Así se verá en Tus cuadernos */}
                  <div className="tapa-color grano relative mt-6 flex h-44 flex-col overflow-hidden rounded-3xl p-5 shadow-card"
                    style={{ '--c': `var(--cat-${color}-text)` } as CSSProperties}>
                    <Icono aria-hidden className="pointer-events-none absolute -right-6 -bottom-8 size-44 rotate-12 opacity-[0.13]" strokeWidth={1.4} />
                    <span className="relative grid size-12 place-items-center rounded-2xl bg-white/20 ring-1 ring-white/25"><Icono className="size-6" /></span>
                    <span className="relative mt-auto line-clamp-2 text-[26px] leading-[1.1] font-extrabold tracking-[-0.02em]">{nombre.trim()}</span>
                    <span className="relative mt-1 text-[12px] text-white/80">{negocio ? 'Negocio · ' : ''}Tuyo · Solo tú</span>
                  </div>
                  <dl className="mt-5 divide-y divide-line rounded-2xl bg-surface px-4 shadow-card">
                    <Resumen etiqueta="Tipo">{TIPOS.find(o => o.valor === tipo)!.titulo}</Resumen>
                    {negocio ? (
                      <>
                        <Resumen etiqueta="Trae">Pedidos, productos, carta por QR y movimientos</Resumen>
                        <Resumen etiqueta="Categorías">Ventas, arriendo, servicios, sueldos, insumos y otros gastos</Resumen>
                      </>
                    ) : (
                      <>
                        <Resumen etiqueta="Empieza">{INICIOS.find(o => o.valor === inicio)!.titulo}</Resumen>
                        <Resumen etiqueta="Meses">{inicio === 'ejemplo' ? `Los del ejemplo (${rangoEjemplo})` : hasta ? `${etiquetaMes(desde)} – ${etiquetaMes(hasta)}` : `Desde ${etiquetaMes(desde)}, indefinido`}</Resumen>
                      </>
                    )}
                    <Resumen etiqueta="Tu permiso">{PERMISOS.propietario.titulo}: puedes invitar a otras personas</Resumen>
                  </dl>
                </>
              )}
            </div>

            {/* Abajo, siempre a mano: el error y el botón para seguir */}
            <div className="sticky bottom-0 -mx-5 bg-[linear-gradient(to_top,var(--bg)_70%,transparent)] px-5 pt-6 pb-[max(env(safe-area-inset-bottom),20px)]">
              {error && <p role="alert" className="mb-3 rounded-2xl bg-neg-soft p-3 text-[13px] font-semibold text-neg-text">{error}</p>}
              <button type="submit" disabled={enviando || (actual === 'nombre' && !nombre.trim())}
                className="foco inline-flex h-14 w-full items-center justify-center gap-2 rounded-full bg-ink text-[16px] font-semibold text-on-ink transition hover:opacity-90 active:scale-[0.98] disabled:opacity-40">
                {actual === 'listo' ? (enviando ? 'Creando…' : 'Crear y entrar') : 'Continuar'}
              </button>
            </div>
          </form>
        </div>
      )}
    </dialog>
  );
}

function Titulo({ titulo, texto }: { titulo: string; texto: string }) {
  return (
    <>
      <h2 className="text-[28px] leading-tight font-extrabold tracking-[-0.02em] lg:text-[34px]">{titulo}</h2>
      <p className="mt-2 text-[14px] text-muted">{texto}</p>
    </>
  );
}

function Resumen({ etiqueta, children }: { etiqueta: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3 text-[13px]">
      <dt className="shrink-0 text-muted">{etiqueta}</dt>
      <dd className="min-w-0 text-right font-semibold">{children}</dd>
    </div>
  );
}
