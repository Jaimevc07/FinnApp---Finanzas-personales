'use client';
// Ajustes (docs/plans/propuestas-ajustes-mezcla.html): perfil arriba, pastillas fijas por sección que bajan a su grupo
// y filas que se despliegan ahí mismo con sus controles (en escritorio, todas abiertas y un menú de secciones a la izquierda).
import {
  BookOpen, Bell, ChevronRight, CircleAlert, CircleUserRound, Download, Eraser, FileSpreadsheet, History, Layers, Monitor, Moon, RotateCcw, Share, Share2,
  ShieldCheck, Smartphone, SquarePlus, Store, Sun, Tags, Upload, Users, type LucideIcon,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Avatar, PERMISOS, PerfilCuenta, TarjetaCuaderno, TarjetaInvitarApp, TarjetaPersonas } from '@/components/cuenta';
import { EstadoConexion } from '@/components/navegacion';
import { TarjetaNotificaciones } from '@/components/notificaciones';
import { TarjetaCategoriasNegocio } from '@/components/negocio/categorias';
import { useDatos } from '@/components/proveedor';
import { ConDatos } from '@/components/shell';
import { BotonPrimario, PastillaSuave, cx } from '@/components/ui/botones';
import { EncabezadoPantalla, Tarjeta } from '@/components/ui/estructura';
import { aplicarTema, temaGuardado, type Tema } from '@/lib/tema';
import { estadoPush, type EstadoPush } from '@/lib/push-cliente';

type Modo = 'ceros' | 'vacio' | 'plantilla';

const OPCIONES_RESTABLECER: { valor: Modo; titulo: string; texto: string; icono: typeof Eraser }[] = [
  { valor: 'ceros', titulo: 'Todo en $ 0', icono: Eraser,
    texto: 'Conserva los nombres de rubros, deudas, metas y productos como plantilla, y deja todos los montos en $ 0.' },
  { valor: 'vacio', titulo: 'Borrar todo', icono: Layers,
    texto: 'Elimina rubros, deudas, metas y listas. Quedan solo las categorías y los meses del plan.' },
  { valor: 'plantilla', titulo: 'Desde una plantilla de Excel', icono: FileSpreadsheet,
    texto: 'Descarga la plantilla, llénala en Excel o Google Sheets y súbela. Reemplaza presupuesto, deudas, metas y configuración; las listas de compras se conservan.' },
];

const clasePastilla = 'foco inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-accent-soft px-3.5 text-[13px] font-semibold text-accent-strong transition hover:brightness-95 active:scale-[0.97]';
type EventoInstalar = Event & { prompt: () => Promise<void> };

export default function Ajustes() {
  return (
    <ConDatos>
      <VistaAjustes />
    </ConDatos>
  );
}

type Seccion = 'cuenta' | 'cuaderno' | 'app' | 'datos';
const SECCIONES: { id: Seccion; titulo: string; icono: LucideIcon }[] = [
  { id: 'cuenta', titulo: 'Cuenta', icono: CircleUserRound },
  { id: 'cuaderno', titulo: 'Cuaderno', icono: BookOpen },
  { id: 'app', titulo: 'App', icono: Smartphone },
  { id: 'datos', titulo: 'Datos', icono: ShieldCheck },
];
const NOMBRE_TEMA: Record<Tema, string> = { sistema: 'Sistema', claro: 'Claro', oscuro: 'Oscuro' };
const TEXTO_PUSH: Partial<Record<EstadoPush, string>> = { activo: 'Activas', apagado: 'Apagadas', bloqueado: 'Bloqueadas', 'instalar-iphone': 'Instala la app', 'sin-soporte': 'No disponibles' };

function VistaAjustes() {
  const { estado, puedeEditar, restablecer, importar, cargarPlantilla, avisar, esNegocio } = useDatos();
  const [tema, setTema] = useState<Tema>('sistema');
  const [instalar, setInstalar] = useState<EventoInstalar | null>(null);
  const [instalada, setInstalada] = useState(false);
  const [push, setPush] = useState<EstadoPush | null>(null);
  const [conservar, setConservar] = useState(false);
  const [modo, setModo] = useState<Modo>('ceros');
  const archivo = useRef<HTMLInputElement>(null);
  const entradaPlantilla = useRef<HTMLInputElement>(null);
  const [plantilla, setPlantilla] = useState<File | null>(null);
  const [errorPlantilla, setErrorPlantilla] = useState('');
  const [cargando, setCargando] = useState(false);
  // Una fila abierta a la vez (en el celular); en escritorio todas se ven abiertas
  const [abierta, setAbierta] = useState<string | null>(null);
  const [activa, setActiva] = useState<Seccion>('cuenta');
  const secciones = useRef<Partial<Record<Seccion, HTMLElement | null>>>({});

  useEffect(() => {
    setTema(temaGuardado());
    setInstalada(matchMedia('(display-mode: standalone)').matches);
    estadoPush().then(setPush).catch(() => {});
    const h = (e: Event) => { e.preventDefault(); setInstalar(e as EventoInstalar); };
    window.addEventListener('beforeinstallprompt', h);
    return () => window.removeEventListener('beforeinstallprompt', h);
  }, []);

  // La pastilla se marca sola según la sección que está a la vista
  useEffect(() => {
    const obs = new IntersectionObserver(entradas => {
      if (window.scrollY < 80) { setActiva('cuenta'); return; }
      const visible = entradas.filter(e => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (visible) setActiva(visible.target.id.replace('ajustes-', '') as Seccion);
    }, { rootMargin: '-25% 0px -65% 0px' });
    Object.values(secciones.current).forEach(el => el && obs.observe(el));
    return () => obs.disconnect();
  }, []);

  const irA = (id: Seccion) => {
    setActiva(id);
    secciones.current[id]?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  };
  const alternar = (id: string) => setAbierta(a => (a === id ? null : id));
  const fila = (id: string) => ({ abierta: abierta === id, onAlternar: () => alternar(id) });
  const ref = (id: Seccion) => (el: HTMLElement | null) => { secciones.current[id] = el; };

  const exportar = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(estado, null, 2)], { type: 'application/json' }));
    a.download = `finnapp-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const c = estado.cuaderno;
  const activos = estado.miembros.filter(m => m.activo);

  return (
    <>
      <EncabezadoPantalla titulo="Ajustes" centrado sinAtajos />
      <div className="-mt-1 flex justify-center"><EstadoConexion /></div>

      <div className="mt-5 lg:grid lg:grid-cols-[220px_minmax(0,1fr)] lg:items-start lg:gap-8">
        {/* Escritorio: menú de secciones */}
        <nav aria-label="Secciones de ajustes" className="sticky top-6 hidden flex-col gap-1 lg:flex">
          {SECCIONES.map(({ id, titulo, icono: I }) => (
            <button key={id} type="button" onClick={() => irA(id)} aria-current={activa === id ? 'true' : undefined}
              className={cx('foco flex min-h-11 items-center gap-2.5 rounded-2xl px-3 text-left text-[14px] font-bold transition',
                activa === id ? 'bg-surface text-ink' : 'text-ink-2 hover:bg-surface')}>
              <I className="size-[18px]" /> {titulo}
            </button>
          ))}
        </nav>

        <div className="min-w-0">
          <section id="ajustes-cuenta" ref={ref('cuenta')} className="scroll-mt-4">
            <PerfilCuenta />
          </section>

          {/* Celular: pastillas fijas que bajan a cada sección */}
          <nav aria-label="Secciones de ajustes"
            className="sticky top-0 z-10 -mx-4 mt-5 flex gap-1.5 overflow-x-auto bg-bg/95 px-4 pt-[max(env(safe-area-inset-top),8px)] pb-2.5 backdrop-blur [scrollbar-width:none] lg:hidden">
            {SECCIONES.map(({ id, titulo, icono: I }) => (
              <button key={id} type="button" onClick={() => irA(id)} aria-current={activa === id ? 'true' : undefined}
                className={cx('foco inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-4 text-[13px] font-bold transition active:scale-[0.97]',
                  activa === id ? 'bg-ink text-on-ink' : 'bg-surface text-ink-2')}>
                <I className="size-4" /> {titulo}
              </button>
            ))}
          </nav>

          <Grupo id="cuaderno" refSeccion={ref('cuaderno')} titulo="Este cuaderno">
            {c && (
              <FilaAjuste icono={esNegocio ? Store : BookOpen} titulo={c.nombre} detalle={PERMISOS[c.permiso].titulo} valor="Cambiar" {...fila('cuaderno')}>
                <TarjetaCuaderno plana />
              </FilaAjuste>
            )}
            <FilaAjuste icono={Users} titulo="Personas" ayuda="Quién ve este cuaderno y qué puede hacer"
              valor={<><span className="flex -space-x-1.5">{activos.slice(0, 3).map(m => <Avatar key={m.usuario_id} nombre={m.nombre} className="size-6 text-[9px] ring-2 ring-surface" />)}</span>{activos.length}</>}
              {...fila('personas')}>
              <TarjetaPersonas plana />
            </FilaAjuste>
            <FilaEnlace icono={History} titulo="Actividad" href="/actividad" />
          </Grupo>

          <Grupo id="app" refSeccion={ref('app')} titulo="Esta app">
            <FilaAjuste icono={Bell} titulo="Notificaciones" ayuda="Avisos en este dispositivo, aunque la app esté cerrada"
              valor={push && TEXTO_PUSH[push] && (push === 'activo'
                ? <span className="inline-flex h-6 items-center gap-1.5 rounded-full bg-pos-soft px-2.5 text-[11px] font-bold text-pos-text"><span className="size-1.5 rounded-full bg-pos" /> Activas</span>
                : TEXTO_PUSH[push])}
              {...fila('notificaciones')}>
              <TarjetaNotificaciones plana />
            </FilaAjuste>
            <FilaAjuste icono={tema === 'claro' ? Sun : tema === 'oscuro' ? Moon : Monitor} titulo="Apariencia" valor={NOMBRE_TEMA[tema]} {...fila('apariencia')}>
              <div role="radiogroup" aria-label="Tema" className="grid grid-cols-3 gap-2">
                {([['sistema', 'Sistema', Monitor], ['claro', 'Claro', Sun], ['oscuro', 'Oscuro', Moon]] as const).map(([v, l, I]) => (
                  <button key={v} type="button" role="radio" aria-checked={tema === v}
                    onClick={() => { setTema(v); aplicarTema(v); }}
                    className={cx('foco flex min-h-[72px] flex-col items-center justify-center gap-2 rounded-2xl p-3 text-[13px] font-semibold transition',
                      tema === v ? 'bg-accent-soft text-ink ring-2 ring-accent' : 'bg-surface hover:bg-surface-2')}>
                    <I className={cx('size-5', tema === v && 'text-accent-strong')} /> {l}
                  </button>
                ))}
              </div>
              <p className="mt-2.5 text-[12px] text-muted">El modo oscuro también cuida la batería en pantallas OLED.</p>
            </FilaAjuste>
            <FilaAjuste icono={Smartphone} titulo="Instalar en el celular" valor={instalada ? 'Instalada' : undefined}
              ayuda={instalada ? 'Ya estás usando la app instalada.' : 'Funciona como una app: ícono propio, pantalla completa y abre sin conexión.'} {...fila('instalar')}>
              <Tarjeta plana titulo="Instalar en el celular" subtitulo={instalada ? 'Ya estás usando la app instalada.' : 'Funciona como una app: ícono propio, pantalla completa y abre sin conexión.'}>
                {instalar && (
                  <BotonPrimario className="mb-4 w-full" onClick={async () => { await instalar.prompt(); setInstalar(null); }}>
                    <Smartphone /> Instalar ahora
                  </BotonPrimario>
                )}
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl bg-surface-2 p-4">
                    <p className="text-[13px] font-semibold">iPhone (Safari)</p>
                    <ol className="mt-2 flex flex-col gap-1.5 text-[12px] text-ink-2">
                      <li className="flex items-center gap-1.5">1. Toca <Share className="size-3.5" /> Compartir</li>
                      <li className="flex items-center gap-1.5">2. Elige <SquarePlus className="size-3.5" /> Agregar a inicio</li>
                      <li>3. Confirma con “Agregar”</li>
                    </ol>
                  </div>
                  <div className="rounded-2xl bg-surface-2 p-4">
                    <p className="text-[13px] font-semibold">Android (Chrome)</p>
                    <ol className="mt-2 flex flex-col gap-1.5 text-[12px] text-ink-2">
                      <li>1. Abre el menú ⋮</li>
                      <li>2. Toca “Instalar app”</li>
                      <li>3. Confirma con “Instalar”</li>
                    </ol>
                  </div>
                </div>
                <p className="mt-3 text-[12px] text-muted">Para usarla en el celular, la app debe estar publicada con HTTPS (o abierta desde la misma red Wi-Fi del computador).</p>
              </Tarjeta>
            </FilaAjuste>
            <FilaAjuste icono={Share2} titulo="Invitar a la app" ayuda="Para que alguien nuevo cree su propia cuenta" {...fila('invitar')}>
              <TarjetaInvitarApp plana />
            </FilaAjuste>
          </Grupo>

          {/* Negocio: sin restablecer, importar ni exportar (dejarían pedidos apuntando a datos borrados); sí sus categorías */}
          <Grupo id="datos" refSeccion={ref('datos')} titulo={esNegocio ? 'Datos del negocio' : 'Datos del cuaderno'}>
            {esNegocio ? (
              <FilaAjuste icono={Tags} titulo="Categorías" detalle="Lo que entra y sale del negocio" valor={String(estado.categorias.length)} {...fila('categorias')}>
                <TarjetaCategoriasNegocio plana />
              </FilaAjuste>
            ) : (
              <>
                <FilaAjuste icono={Download} titulo="Copia de seguridad" detalle={puedeEditar ? 'Exportar o importar' : 'Exportar'} {...fila('copia')}>
                  <Tarjeta plana titulo="Copia de seguridad" subtitulo={puedeEditar ? 'Descarga los datos del cuaderno en un archivo o recupéralos desde uno' : 'Descarga los datos del cuaderno en un archivo'}>
                    <div className="flex flex-wrap gap-2">
                      <PastillaSuave icono={Download} onClick={exportar}>Exportar copia</PastillaSuave>
                      {puedeEditar && <PastillaSuave icono={Upload} tono="neutro" onClick={() => archivo.current?.click()}>Importar copia</PastillaSuave>}
                      <input ref={archivo} type="file" accept="application/json,.json" className="hidden" onChange={async e => {
                        const f = e.target.files?.[0];
                        e.target.value = '';
                        if (!f || !confirm(`Importar reemplaza todos los datos de «${estado.cuaderno?.nombre ?? 'este cuaderno'}» por los del archivo. ¿Continuar?`)) return;
                        try { await importar(JSON.parse(await f.text())); avisar('Copia importada'); }
                        catch { avisar('El archivo no es una copia válida de FinnApp'); }
                      }} />
                    </div>
                  </Tarjeta>
                </FilaAjuste>
                {puedeEditar && (
                  <FilaAjuste icono={RotateCcw} titulo="Restablecer datos" peligro ayuda="Para armar el presupuesto desde cero. Exporta una copia antes si quieres guardar lo actual." {...fila('restablecer')}>
                    <Tarjeta plana titulo="Restablecer datos" subtitulo="Para armar el presupuesto del cuaderno desde cero. Exporta una copia antes si quieres guardar lo actual.">
                      <div role="radiogroup" aria-label="Cómo restablecer" className="flex flex-col gap-2">
                        {OPCIONES_RESTABLECER.map(o => (
                          <button key={o.valor} type="button" role="radio" aria-checked={modo === o.valor} onClick={() => setModo(o.valor)}
                            className={cx('foco flex items-start gap-3 rounded-2xl border p-4 text-left transition',
                              modo === o.valor ? 'border-accent bg-accent-soft' : 'border-line hover:bg-surface-2')}>
                            <span className={cx('mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border-2', modo === o.valor ? 'border-accent-fill bg-surface' : 'border-line')}>
                              {modo === o.valor && <span className="size-2.5 rounded-full bg-accent-fill" />}
                            </span>
                            <span className="min-w-0">
                              <span className="flex items-center gap-2 text-[14px] font-semibold"><o.icono className="size-4 text-ink-2" /> {o.titulo}</span>
                              <span className="mt-0.5 block text-[12px] text-muted">{o.texto}</span>
                            </span>
                          </button>
                        ))}
                      </div>
                      {modo === 'plantilla' && (
                        <div className="mt-3 flex flex-col gap-4 rounded-2xl bg-surface-2 p-4">
                          <div>
                            <p className="text-[13px] font-semibold">1. Descarga la plantilla</p>
                            <p className="mt-0.5 text-[12px] text-muted">Trae tu plan actual (meses, rubros, deudas y metas) para que solo cambies lo necesario. Adentro hay instrucciones.</p>
                            <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-2">
                              <a href="/api/plantilla" download className={clasePastilla}><Download className="size-4" /> Descargar plantilla</a>
                              <a href="/api/plantilla?vacia=1" download className="foco rounded-full text-[13px] font-semibold text-accent-strong underline-offset-2 hover:underline">
                                o en blanco (sin montos)
                              </a>
                            </div>
                          </div>
                          <div>
                            <p className="text-[13px] font-semibold">2. Llénala y súbela</p>
                            <p className="mt-0.5 text-[12px] text-muted">Guárdala como .xlsx (en Google Sheets: Archivo → Descargar → Microsoft Excel).</p>
                            <div className="mt-2.5 flex min-w-0 flex-wrap items-center gap-2">
                              <PastillaSuave icono={Upload} tono="neutro" className="bg-surface!" onClick={() => entradaPlantilla.current?.click()}>
                                {plantilla ? 'Cambiar archivo' : 'Elegir archivo'}
                              </PastillaSuave>
                              {plantilla && (
                                <span className="flex min-w-0 items-center gap-1.5 text-[12px] font-semibold text-ink-2">
                                  <FileSpreadsheet className="size-4 shrink-0 text-pos-text" /> <span className="truncate">{plantilla.name}</span>
                                </span>
                              )}
                              <input ref={entradaPlantilla} type="file" className="hidden"
                                accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                                onChange={e => { setPlantilla(e.target.files?.[0] ?? null); setErrorPlantilla(''); e.target.value = ''; }} />
                            </div>
                          </div>
                          {errorPlantilla && (
                            <p role="alert" className="flex items-start gap-2 rounded-2xl bg-neg-soft p-3 text-[12px] text-ink-2">
                              <CircleAlert className="mt-px size-4 shrink-0 text-neg-text" />
                              <span><b className="font-semibold text-neg-text">No se pudo cargar.</b> {errorPlantilla}</span>
                            </p>
                          )}
                        </div>
                      )}
                      <label className="mt-4 flex items-center gap-3 text-[13px]">
                        <input type="checkbox" checked={conservar} onChange={e => setConservar(e.target.checked)} className="size-5 accent-[var(--accent-fill)]" />
                        Conservar los movimientos registrados
                      </label>
                      <PastillaSuave icono={modo === 'plantilla' ? Upload : RotateCcw} tono="neg" className="mt-4"
                        disabled={cargando || (modo === 'plantilla' && !plantilla)}
                        onClick={async () => {
                          if (modo === 'plantilla') {
                            if (!plantilla) return;
                            if (!confirm(`Cargar "${plantilla.name}": reemplaza el presupuesto, las deudas, las metas y la configuración por los de la plantilla. `
                              + `Las listas de compras se conservan${conservar ? ' y también los movimientos' : '; los movimientos se borran'}.\n\n¿Continuar?`)) return;
                            setCargando(true);
                            setErrorPlantilla('');
                            try {
                              await cargarPlantilla(plantilla, conservar);
                              setPlantilla(null);
                              avisar('Plantilla cargada: revisa tu presupuesto');
                            } catch (e) {
                              setErrorPlantilla(e instanceof Error ? e.message : 'Revisa el archivo e inténtalo de nuevo.');
                            } finally {
                              setCargando(false);
                            }
                            return;
                          }
                          const o = OPCIONES_RESTABLECER.find(x => x.valor === modo)!;
                          if (!confirm(`${o.titulo}: ${o.texto}\n\nEsto no se puede deshacer. ¿Continuar?`)) return;
                          await restablecer(modo, conservar).catch(() => {});
                          avisar(modo === 'vacio' ? 'Todo borrado: empieza a armar tu plan' : 'Montos en $ 0: ya puedes armar el presupuesto');
                        }}>
                        {modo === 'plantilla' ? (cargando ? 'Cargando…' : 'Cargar plantilla') : 'Restablecer'}
                      </PastillaSuave>
                    </Tarjeta>
                  </FilaAjuste>
                )}
              </>
            )}
          </Grupo>
        </div>
      </div>
    </>
  );
}

/** Grupo de filas con su micro-título; es el destino de la pastilla de su sección. */
function Grupo({ id, refSeccion, titulo, children }: { id: Seccion; refSeccion: (el: HTMLElement | null) => void; titulo: string; children: ReactNode }) {
  return (
    <section id={`ajustes-${id}`} ref={refSeccion} aria-label={titulo} className="mt-6 scroll-mt-20 lg:scroll-mt-6">
      <h2 className="px-1.5 pb-2 text-[10.5px] font-extrabold tracking-[0.12em] text-muted uppercase">{titulo}</h2>
      <div className="divide-y divide-line overflow-hidden rounded-[22px] bg-surface shadow-card">{children}</div>
    </section>
  );
}

const claseTile = 'grid size-[34px] shrink-0 place-items-center rounded-[11px]';

/** Fila que se despliega ahí mismo con su contenido. En escritorio siempre está abierta (hay espacio). */
function FilaAjuste({ icono: I, titulo, detalle, ayuda, valor, peligro, abierta, onAlternar, children }: {
  icono: LucideIcon; titulo: string;
  /** Siempre visible bajo el título */ detalle?: string;
  /** Solo con la fila abierta (y siempre en escritorio) */ ayuda?: string;
  valor?: ReactNode; peligro?: boolean; abierta: boolean; onAlternar: () => void; children: ReactNode;
}) {
  return (
    <div>
      <button type="button" onClick={onAlternar} aria-expanded={abierta}
        className="foco flex min-h-14 w-full items-center gap-3 px-3.5 py-2 text-left transition hover:bg-surface-2 lg:pointer-events-none lg:pt-4">
        <span className={cx(claseTile, peligro ? 'bg-neg-soft text-neg-text' : 'bg-panel text-ink-2 shadow-card')}><I className="size-[17px]" /></span>
        <span className="min-w-0 flex-1">
          <span className={cx('block truncate text-[14.5px] font-semibold', peligro && 'text-neg-text')}>{titulo}</span>
          {detalle && <span className="block truncate text-[11.5px] text-muted">{detalle}</span>}
          {ayuda && <span className={cx('block text-[11.5px] text-muted', !abierta && 'max-lg:hidden')}>{ayuda}</span>}
        </span>
        {valor && <span className="inline-flex shrink-0 items-center gap-1.5 text-[13px] text-muted">{valor}</span>}
        <ChevronRight aria-hidden className={cx('size-[18px] shrink-0 text-muted/70 transition duration-200 lg:hidden', abierta && 'rotate-90')} />
      </button>
      <div className={cx('mx-1.5 mb-1.5 rounded-2xl bg-panel p-4 shadow-card lg:mx-3.5 lg:mb-3.5', !abierta && 'max-lg:hidden')}>{children}</div>
    </div>
  );
}

/** Fila que lleva a otra pantalla. */
function FilaEnlace({ icono: I, titulo, href }: { icono: LucideIcon; titulo: string; href: string }) {
  return (
    <Link href={href} className="foco flex min-h-14 items-center gap-3 px-3.5 py-2 transition hover:bg-surface-2">
      <span className={cx(claseTile, 'bg-panel text-ink-2 shadow-card')}><I className="size-[17px]" /></span>
      <span className="min-w-0 flex-1 truncate text-[14.5px] font-semibold">{titulo}</span>
      <ChevronRight aria-hidden className="size-[18px] shrink-0 text-muted/70" />
    </Link>
  );
}
