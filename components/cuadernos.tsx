'use client';
// Pre-vista: los cuadernos de la cuenta (cada uno con sus propios datos y su gente), las invitaciones
// recibidas y crear un cuaderno nuevo. Al elegir uno se entra a la app con sus datos.
import { ArrowRight, ArrowUpRight, BookOpen, CircleAlert, LogOut, Mail, Plus, Store } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState, type CSSProperties } from 'react';
import { cuadernoElegido, elegirCuaderno, olvidarCuaderno } from '@/lib/cuaderno-cliente';
import { resolverIcono } from '@/lib/iconos';
import { cuando, primerNombre } from '@/lib/miembros';
import { supabaseNavegador } from '@/lib/supabase/cliente';
import type { InvitacionRecibida, ResumenCuaderno } from '@/lib/tipos';
import { Avatar, InsigniaPermiso, PERMISOS } from './cuenta';
import { borrarCopiaLocal } from './proveedor';
import { BotonCircular, PastillaSuave, cx } from './ui/botones';
import { Esqueleto, Tarjeta } from './ui/estructura';
import { Marca } from './ui/marca';
import { AsistenteNuevoCuaderno } from './nuevo-cuaderno';
import { Aurora } from './aurora';
import { BotonTema } from './boton-tema';
import { colorCategoria, type ColorCategoria } from '@/lib/colores';

type Datos = { yo: { id: string; nombre: string; correo: string }; cuadernos: ResumenCuaderno[]; invitaciones: InvitacionRecibida[] };

export function PreVistaCuadernos() {
  const params = useSearchParams();
  const [datos, setDatos] = useState<Datos | null>(null);
  const [error, setError] = useState(params.get('error') === 'sin-acceso' ? 'Ya no tienes acceso a ese cuaderno.' : '');
  const [creando, setCreando] = useState(false);
  const [ocupado, setOcupado] = useState<number | null>(null);
  const [ultimo, setUltimo] = useState<number | null>(null);

  const cargar = useCallback(async () => {
    const r = await fetch('/api/cuadernos', { cache: 'no-store' });
    const d = await r.json().catch(() => ({}));
    if (r.status === 401) { window.location.href = '/login?volver=%2Fcuadernos'; return; }
    if (d.codigo === 'sin-cuenta') {
      await supabaseNavegador().auth.signOut().catch(() => {});
      window.location.href = '/login?error=sin-acceso';
      return;
    }
    if (!r.ok) { setError(d.error || 'No se pudieron cargar los cuadernos'); return; }
    setDatos(d);
  }, []);

  useEffect(() => { setUltimo(cuadernoElegido()); cargar(); }, [cargar]);

  const entrar = (id: number) => {
    setOcupado(id);
    elegirCuaderno(id);
    window.location.href = '/';
  };

  async function responder(inv: InvitacionRecibida, aceptar: boolean) {
    setOcupado(-inv.id);
    const r = await fetch(`/api/invitaciones/${inv.id}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ aceptar }) });
    const d = await r.json().catch(() => ({}));
    setOcupado(null);
    if (!r.ok) { setError(d.error || 'No se pudo responder la invitación'); return; }
    if (aceptar && d.cuadernoId) entrar(d.cuadernoId);
    else cargar();
  }

  async function salir() {
    if (!confirm('¿Cerrar sesión en este dispositivo?')) return;
    await supabaseNavegador().auth.signOut().catch(() => {});
    borrarCopiaLocal();
    olvidarCuaderno();
    window.location.href = '/login';
  }

  const personas = datos ? new Set(datos.cuadernos.flatMap(c => c.personas.map(p => p.usuario_id))).size : 0;
  const n = datos?.cuadernos.length ?? 0;
  // El último que abriste va primero (bloque grande); los demás, en su orden
  const ordenados = datos ? [...datos.cuadernos].sort((a, b) => Number(b.id === ultimo) - Number(a.id === ultimo)) : [];

  return (
    <main className="mx-auto min-h-dvh w-full max-w-[480px] px-4 pb-16 md:max-w-[760px] lg:max-w-[1040px]">
      <Aurora />
      <header className="flex items-center gap-3 pt-[max(env(safe-area-inset-top),16px)] pb-2 lg:pt-8">
        {datos
          ? <Avatar nombre={datos.yo.nombre} className="size-11" />
          : <span className="grid size-11 shrink-0 place-items-center rounded-full bg-ink"><Marca className="size-6" claro /></span>}
        <div className="min-w-0 flex-1">
          <p className="truncate text-[22px] leading-tight font-bold tracking-tight lg:text-[26px]">{datos ? `Hola, ${primerNombre(datos.yo.nombre)}` : 'Hola'}</p>
          <p className="mt-0.5 truncate text-[12px] text-muted lg:text-[13px]">Finanzas Hogar · <b className="font-semibold text-ink">elige un cuaderno</b></p>
        </div>
        <BotonTema />
        <BotonCircular etiqueta="Cerrar sesión" onClick={salir}><LogOut /></BotonCircular>
      </header>

      {/* Cabecera sutil: título con su dato y la acción a la derecha */}
      <section className="mt-6 flex items-end justify-between gap-4 lg:mt-10">
        <div className="min-w-0">
          <h1 className="text-[20px] leading-tight font-bold tracking-tight lg:text-[24px]">Tus cuadernos</h1>
          <p className="mt-0.5 text-[13px] text-muted">
            {datos
              ? <>{n} {n === 1 ? 'cuaderno' : 'cuadernos'} · {personas} {personas === 1 ? 'persona' : 'personas'}{datos.invitaciones.length > 0 && <> · <b className="font-semibold text-accent-strong">{datos.invitaciones.length} {datos.invitaciones.length === 1 ? 'invitación' : 'invitaciones'}</b></>}</>
              : 'Cargando…'}
          </p>
        </div>
        <button type="button" onClick={() => setCreando(true)}
          className="foco inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-ink px-4 text-[13px] font-semibold text-on-ink transition hover:opacity-90 active:scale-[0.97]">
          <Plus className="size-4" strokeWidth={2.4} /> Nuevo
        </button>
      </section>

      {error && (
        <p role="alert" className="mt-5 flex items-start gap-2 rounded-2xl bg-neg-soft p-3 text-[13px] font-semibold text-neg-text">
          <CircleAlert className="mt-0.5 size-4 shrink-0" /> {error}
        </p>
      )}

      {datos && datos.invitaciones.length > 0 && (
        <Tarjeta className="mt-6" titulo="Te invitaron" subtitulo="Acepta para ver el cuaderno con el permiso que te dieron">
          <ul className="flex flex-col divide-y divide-line">
            {datos.invitaciones.map(i => (
              <li key={i.id} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-accent-soft text-accent-strong"><Mail className="size-5" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-semibold">{i.cuaderno}</p>
                    <p className="truncate text-[12px] text-muted">{i.invitado_por ? `Invitación de ${primerNombre(i.invitado_por)}` : 'Invitación'} · {cuando(i.creado)}</p>
                    <div className="mt-1"><InsigniaPermiso permiso={i.permiso} /></div>
                  </div>
                </div>
                <div className="flex gap-2 [&>*]:flex-1 sm:[&>*]:flex-none">
                  <PastillaSuave tono="neutro" className="justify-center" disabled={ocupado !== null} onClick={() => responder(i, false)}>Rechazar</PastillaSuave>
                  <PastillaSuave className="justify-center" disabled={ocupado !== null} onClick={() => responder(i, true)}>{ocupado === -i.id ? 'Uniéndote…' : 'Aceptar'}</PastillaSuave>
                </div>
              </li>
            ))}
          </ul>
        </Tarjeta>
      )}

      {/* Bento: el último que abriste en grande (2 columnas; en escritorio, 2×2) y los demás alrededor */}
      <div className="mt-5 grid grid-cols-2 gap-3 lg:auto-rows-[200px] lg:grid-cols-4 lg:gap-4">
        {!datos ? (
          <>
            <Esqueleto className="col-span-2 h-[232px] rounded-3xl lg:row-span-2 lg:h-auto" />
            {[0, 1].map(i => <Esqueleto key={i} className="h-[184px] rounded-3xl lg:h-auto" />)}
          </>
        ) : (
          <>
            {ordenados.map((c, i) => {
              const props = {
                c,
                color: colorCategoria(c.nombre, datos.cuadernos),
                abriendo: ocupado === c.id,
                deshabilitado: ocupado !== null,
                onEntrar: () => entrar(c.id),
              };
              return i === 0
                ? <BloqueDestacado key={c.id} {...props} elUltimo={ultimo === c.id} />
                : <BloqueCuaderno key={c.id} {...props} />;
            })}
            {/* Vidrio: crear otro cuaderno */}
            <button type="button" onClick={() => setCreando(true)}
              className={cx('foco group flex min-h-[184px] min-w-0 flex-col items-start justify-between rounded-3xl border border-line bg-surface/50 p-4 text-left shadow-card backdrop-blur-xl transition hover:-translate-y-0.5 hover:bg-surface/80 lg:p-5',
                // En el celular, si queda solo en su fila (después del grande, un número par de bloques), ocupa las dos columnas
                (ordenados.length === 0 || ordenados.length % 2 === 1) && 'col-span-2 lg:col-span-1')}>
              <span className="fab-gradiente grid size-11 place-items-center rounded-2xl transition group-hover:rotate-90"><Plus className="size-5" strokeWidth={2.4} /></span>
              <span>
                <span className="block text-[15px] font-bold tracking-tight">Nuevo cuaderno</span>
                <span className="mt-0.5 block text-[12px] text-muted">Otro hogar, un viaje, un negocio…</span>
              </span>
            </button>
          </>
        )}
      </div>

      {datos && !datos.cuadernos.length && !datos.invitaciones.length && (
        <p className="mt-6 text-center text-[13px] text-muted">Aún no tienes cuadernos. Crea el primero o pide que te inviten a uno.</p>
      )}

      <AsistenteNuevoCuaderno abierta={creando} onCerrar={() => setCreando(false)} onCreado={entrar} indice={datos?.cuadernos.length ?? 0} />
    </main>
  );
}

type PropsBloque = {
  c: ResumenCuaderno; color: ColorCategoria; abriendo: boolean; deshabilitado: boolean; onEntrar: () => void;
};

/** Sin ícono elegido: libro (adivinar por el nombre confunde, p. ej. "María" → mar) */
const iconoCuaderno = (c: ResumenCuaderno) => (c.icono ? resolverIcono(c.icono, c.nombre, 'book-open') : c.tipo === 'negocio' ? Store : BookOpen);
const tipoCuaderno = (c: ResumenCuaderno) => (c.permiso === 'propietario' ? 'Tuyo' : `Compartido · ${PERMISOS[c.permiso].titulo}`);

/** Pastilla "Negocio": distingue de un vistazo los cuadernos de negocio de los del hogar. */
function EtiquetaNegocio({ grande }: { grande?: boolean }) {
  return (
    <span className={cx('inline-flex shrink-0 items-center gap-1 rounded-full bg-white/20 font-semibold ring-1 ring-white/25 backdrop-blur-sm',
      grande ? 'h-[26px] px-2.5 text-[11px]' : 'h-6 px-2 text-[10.5px]')}>
      <Store className={grande ? 'size-3.5' : 'size-3'} strokeWidth={2.2} aria-hidden /> Negocio
    </span>
  );
}
const cuandoCambio = (c: ResumenCuaderno, abriendo: boolean) =>
  abriendo ? 'Abriendo…' : c.ultimo_cambio ? `Cambió ${cuando(c.ultimo_cambio)}` : 'Sin cambios aún';

function Caras({ c, tam = 'size-7 text-[10px]' }: { c: ResumenCuaderno; tam?: string }) {
  return (
    <span className="flex shrink-0 -space-x-2">
      {c.personas.slice(0, 4).map(p => <Avatar key={p.usuario_id} nombre={p.nombre} className={cx(tam, 'ring-2 ring-white/30')} />)}
    </span>
  );
}

/** Bloque grande: el último cuaderno que abriste (o el primero), a todo color y con "Continuar". */
function BloqueDestacado({ c, color, abriendo, deshabilitado, onEntrar, elUltimo }: PropsBloque & { elUltimo: boolean }) {
  const Icono = iconoCuaderno(c);
  return (
    <button type="button" onClick={onEntrar} disabled={deshabilitado} aria-label={`Continuar en ${c.nombre}`}
      className="tapa-color grano foco group relative col-span-2 flex min-h-[232px] min-w-0 flex-col overflow-hidden rounded-3xl p-5 text-left shadow-card transition duration-300 hover:-translate-y-0.5 active:scale-[0.99] disabled:cursor-default lg:row-span-2 lg:p-7"
      style={{ '--c': `var(--cat-${color}-text)` } as CSSProperties}>
      {/* Ícono gigante como marca de agua */}
      <Icono aria-hidden className="pointer-events-none absolute -right-8 -bottom-10 size-56 rotate-12 opacity-[0.13] transition duration-500 group-hover:scale-110 group-hover:rotate-6 lg:size-72" strokeWidth={1.4} />
      <span className="relative flex items-start justify-between gap-3">
        <span className="flex min-w-0 flex-wrap items-center gap-1.5">
          <span className="inline-flex h-[26px] items-center gap-1.5 rounded-full bg-white/15 px-2.5 text-[11px] font-semibold backdrop-blur-sm">
            <span className="size-1.5 rounded-full bg-[var(--sec)]" /> {elUltimo ? 'El último que abriste' : 'Tu cuaderno'}
          </span>
          {c.tipo === 'negocio' && <EtiquetaNegocio grande />}
        </span>
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-white/20 ring-1 ring-white/25"><Icono className="size-6" /></span>
      </span>
      <span className="relative mt-auto pt-6">
        <span className="line-clamp-2 text-[26px] leading-[1.1] font-extrabold tracking-[-0.02em] lg:text-[34px]">{c.nombre}</span>
        <span className="mt-1.5 block text-[12px] text-white/80 lg:text-[13px]">{tipoCuaderno(c)} · {cuandoCambio(c, abriendo)}</span>
      </span>
      <span className="relative mt-5 flex items-center justify-between gap-3">
        <span className="flex min-w-0 items-center gap-2">
          <Caras c={c} tam="size-8 text-[11px]" />
          <span className="truncate text-[12px] font-medium text-white/85">{c.personas.length === 1 ? 'Solo tú' : `${c.personas.length} personas`}</span>
        </span>
        <span className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-white px-4 text-[13px] font-bold text-[#111113] shadow-sm transition group-hover:gap-2.5">
          {abriendo ? 'Abriendo…' : 'Continuar'} <ArrowRight className="size-4" />
        </span>
      </span>
    </button>
  );
}

/** Bloque pequeño de color: los demás cuadernos. */
function BloqueCuaderno({ c, color, abriendo, deshabilitado, onEntrar }: PropsBloque) {
  const Icono = iconoCuaderno(c);
  return (
    <button type="button" onClick={onEntrar} disabled={deshabilitado} aria-label={`Entrar a ${c.nombre}`}
      className="tapa-color grano foco group relative flex min-h-[184px] min-w-0 flex-col overflow-hidden rounded-3xl p-4 text-left shadow-card transition duration-300 hover:-translate-y-0.5 active:scale-[0.98] disabled:cursor-default lg:p-5"
      style={{ '--c': `var(--cat-${color}-text)` } as CSSProperties}>
      <Icono aria-hidden className="pointer-events-none absolute -right-6 -bottom-6 size-32 rotate-12 opacity-[0.12] transition duration-500 group-hover:scale-110 group-hover:rotate-6" strokeWidth={1.4} />
      <span className="relative flex items-start justify-between gap-2">
        <span className="flex min-w-0 items-center gap-2">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/20 ring-1 ring-white/25"><Icono className="size-5" /></span>
          {c.tipo === 'negocio' && <EtiquetaNegocio />}
        </span>
        <ArrowUpRight className="size-5 shrink-0 opacity-0 transition duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-90" aria-hidden />
      </span>
      <span className="relative mt-auto pt-4">
        <span className="line-clamp-2 text-[15px] leading-snug font-bold tracking-tight lg:text-[16px]">{c.nombre}</span>
        <span className="mt-0.5 block truncate text-[11px] text-white/75">{tipoCuaderno(c)}</span>
      </span>
      <span className="relative mt-3 flex min-w-0 items-center justify-between gap-2">
        <Caras c={c} tam="size-6 text-[9px]" />
        <span className="truncate text-[11px] text-white/75">{abriendo ? 'Abriendo…' : c.ultimo_cambio ? cuando(c.ultimo_cambio) : ''}</span>
      </span>
    </button>
  );
}
