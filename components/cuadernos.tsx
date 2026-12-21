'use client';
// Pre-vista: los cuadernos de la cuenta (cada uno con sus propios datos y su gente), las invitaciones
// recibidas y crear un cuaderno nuevo. Al elegir uno se entra a la app con sus datos.
// Diseño: docs/plans/propuestas-cuadernos.html (propuesta 2 · Lista): el último que abriste en la tarjeta
// negra con "Continuar" y los demás en una lista agrupada en Hogar y Negocios.
import { ArrowRight, BookOpen, ChevronRight, CircleAlert, LogOut, Mail, Plus, Store } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { cuadernoElegido, elegirCuaderno, olvidarCuaderno } from '@/lib/cuaderno-cliente';
import { resolverIcono } from '@/lib/iconos';
import { cuando, primerNombre } from '@/lib/miembros';
import { supabaseNavegador } from '@/lib/supabase/cliente';
import type { InvitacionRecibida, ResumenCuaderno } from '@/lib/tipos';
import { Avatar, InsigniaPermiso, PERMISOS } from './cuenta';
import { borrarCopiaLocal } from './proveedor';
import { PastillaSuave, cx } from './ui/botones';
import { Esqueleto } from './ui/estructura';
import { Logotipo } from './ui/marca';
import { AsistenteNuevoCuaderno } from './nuevo-cuaderno';
import { BotonTema } from './boton-tema';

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

  // El último que abriste va en la tarjeta negra; los demás, en la lista por tipo
  const destacado = datos ? (datos.cuadernos.find(c => c.id === ultimo) ?? datos.cuadernos[0]) : undefined;
  const resto = datos ? datos.cuadernos.filter(c => c !== destacado) : [];
  const grupos = [
    { titulo: 'Hogar', items: resto.filter(c => c.tipo !== 'negocio') },
    { titulo: 'Negocios', items: resto.filter(c => c.tipo === 'negocio') },
  ].filter(g => g.items.length > 0);

  return (
    <main className="mx-auto min-h-dvh w-full max-w-[480px] px-4 pb-16 md:max-w-[760px] lg:max-w-[1040px]">
      <header className="flex items-center gap-2 pt-[max(env(safe-area-inset-top),16px)] pb-2 lg:pt-8">
        <Logotipo className="min-w-0 flex-1" />
        <BotonTema />
        {datos && <Avatar nombre={datos.yo.nombre} className="size-10" />}
      </header>

      <section className="mt-6 flex items-end justify-between gap-4 lg:mt-10">
        <div className="min-w-0">
          <h1 className="truncate text-[22px] leading-tight font-bold tracking-tight lg:text-[26px]">{datos ? `Hola, ${primerNombre(datos.yo.nombre)}` : 'Hola'}</h1>
          <p className="mt-0.5 text-[13px] text-muted">
            {!datos ? 'Cargando…' : datos.cuadernos.length ? '¿En qué cuaderno trabajamos hoy?' : 'Crea tu primer cuaderno para empezar'}
          </p>
        </div>
        <button type="button" onClick={() => setCreando(true)}
          className="foco inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-ink px-4 text-[13px] font-semibold text-on-ink transition hover:opacity-90 active:scale-[0.97] lg:hidden">
          <Plus className="size-4" strokeWidth={2.4} /> Nuevo
        </button>
      </section>

      {error && (
        <p role="alert" className="mt-5 flex items-start gap-2 rounded-2xl bg-neg-soft p-3 text-[13px] font-semibold text-neg-text">
          <CircleAlert className="mt-0.5 size-4 shrink-0" /> {error}
        </p>
      )}

      {/* Móvil: una columna. Escritorio: la tarjeta negra y las invitaciones a la izquierda, la lista a la derecha */}
      <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-start lg:gap-6">
        <div className="flex min-w-0 flex-col gap-3">
          {!datos
            ? <Esqueleto className="h-[236px] rounded-3xl" />
            : destacado && (
              <TarjetaContinuar c={destacado} elUltimo={ultimo === destacado.id} abriendo={ocupado === destacado.id}
                deshabilitado={ocupado !== null} onEntrar={() => entrar(destacado.id)} />
            )}

          {datos?.invitaciones.map(i => (
            <div key={i.id} className="rounded-[22px] border border-line bg-panel p-3.5">
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-warn-soft text-warn-text"><Mail className="size-[18px]" /></span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-bold">{i.invitado_por ? `${primerNombre(i.invitado_por)} te invitó` : 'Te invitaron'}</p>
                  <p className="truncate text-[12px] text-muted">«{i.cuaderno}» · {PERMISOS[i.permiso].titulo} · {cuando(i.creado)}</p>
                </div>
              </div>
              <div className="mt-3 flex gap-2 [&>*]:flex-1">
                <PastillaSuave tono="neutro" className="justify-center" disabled={ocupado !== null} onClick={() => responder(i, false)}>Rechazar</PastillaSuave>
                <PastillaSuave className="justify-center" disabled={ocupado !== null} onClick={() => responder(i, true)}>{ocupado === -i.id ? 'Uniéndote…' : 'Aceptar'}</PastillaSuave>
              </div>
            </div>
          ))}
        </div>

        <div className="flex min-w-0 flex-col gap-5">
          {!datos ? (
            <Esqueleto className="h-[150px] rounded-[22px]" />
          ) : (
            grupos.map(g => (
              <section key={g.titulo} aria-label={g.titulo}>
                <h2 className="flex justify-between px-1.5 pb-2 text-[10.5px] font-extrabold tracking-[0.12em] text-muted uppercase">
                  <span>{g.titulo}</span><span>{g.items.length}</span>
                </h2>
                <ul className="divide-y divide-line overflow-hidden rounded-[22px] bg-surface shadow-card">
                  {g.items.map(c => (
                    <li key={c.id}><FilaCuaderno c={c} abriendo={ocupado === c.id} deshabilitado={ocupado !== null} onEntrar={() => entrar(c.id)} /></li>
                  ))}
                </ul>
              </section>
            ))
          )}

          {datos && (
            <button type="button" onClick={() => setCreando(true)}
              className="foco group flex min-h-16 items-center gap-3 rounded-[22px] border-2 border-dashed border-line p-3 text-left transition hover:bg-surface">
              <span className="grid size-[42px] shrink-0 place-items-center rounded-[14px] border-2 border-dashed border-muted/40 text-ink-2 transition group-hover:rotate-90"><Plus className="size-5" /></span>
              <span className="min-w-0">
                <span className="block text-[15px] font-bold tracking-tight text-ink-2">Nuevo cuaderno</span>
                <span className="block text-[12px] text-muted">Otro hogar, un viaje, un negocio…</span>
              </span>
            </button>
          )}

          <button type="button" onClick={salir}
            className="foco mx-auto inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-[13px] font-bold text-muted transition hover:text-ink">
            <LogOut className="size-4" /> Cerrar sesión
          </button>
        </div>
      </div>

      <AsistenteNuevoCuaderno abierta={creando} onCerrar={() => setCreando(false)} onCreado={entrar} indice={datos?.cuadernos.length ?? 0} />
    </main>
  );
}

type PropsCuaderno = { c: ResumenCuaderno; abriendo: boolean; deshabilitado: boolean; onEntrar: () => void };

/** Sin ícono elegido: libro (adivinar por el nombre confunde, p. ej. "María" → mar) */
const iconoCuaderno = (c: ResumenCuaderno) => (c.icono ? resolverIcono(c.icono, c.nombre, 'book-open') : c.tipo === 'negocio' ? Store : BookOpen);
const deQuien = (c: ResumenCuaderno) => (c.permiso === 'propietario' ? 'Tuyo' : `Compartido · ${PERMISOS[c.permiso].titulo}`);
const cuantos = (c: ResumenCuaderno) => (c.personas.length === 1 ? 'Solo tú' : `${c.personas.length} personas`);

function Caras({ c }: { c: ResumenCuaderno }) {
  return (
    <span className="flex shrink-0 -space-x-2">
      {c.personas.slice(0, 4).map(p => <Avatar key={p.usuario_id} nombre={p.nombre} className="size-8 text-[11px] ring-2 ring-[#0a0a0b]" apagado />)}
    </span>
  );
}

/** Tarjeta negra: el último cuaderno que abriste (o el primero), con "Continuar". */
function TarjetaContinuar({ c, abriendo, deshabilitado, onEntrar, elUltimo }: PropsCuaderno & { elUltimo: boolean }) {
  const Icono = iconoCuaderno(c);
  return (
    <button type="button" onClick={onEntrar} disabled={deshabilitado} aria-label={`Continuar en ${c.nombre}`}
      className="zona-oscura foco group relative flex min-h-[236px] min-w-0 flex-col overflow-hidden rounded-3xl p-5 text-left transition duration-300 hover:-translate-y-0.5 active:scale-[0.99] disabled:cursor-default lg:min-h-[300px] lg:p-7">
      <Icono aria-hidden className="pointer-events-none absolute -right-7 -bottom-9 size-44 rotate-12 opacity-[0.07] transition duration-500 group-hover:rotate-6 lg:size-60" strokeWidth={1.4} />
      <span className="relative flex items-start justify-between gap-3">
        <span className="flex min-w-0 flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-[10.5px] font-extrabold tracking-[0.12em] text-muted uppercase">
            <span className="size-1.5 rounded-full bg-ink" /> {elUltimo ? 'Seguir donde ibas' : 'Tu cuaderno'}
          </span>
          {c.tipo === 'negocio' && (
            <span className="inline-flex h-6 items-center gap-1 rounded-full bg-surface-2 px-2 text-[10.5px] font-semibold"><Store className="size-3" aria-hidden /> Negocio</span>
          )}
        </span>
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-surface-2"><Icono className="size-5" /></span>
      </span>
      <span className="relative mt-auto pt-7">
        <span className="line-clamp-2 text-[28px] leading-[1.08] font-bold tracking-[-0.035em] lg:text-[36px]">{c.nombre}</span>
        <span className="mt-1.5 block text-[12.5px] text-muted">
          {deQuien(c)} · {abriendo ? 'Abriendo…' : c.ultimo_cambio ? `Cambió ${cuando(c.ultimo_cambio)}` : 'Sin cambios aún'}
        </span>
      </span>
      <span className="relative mt-5 flex items-center justify-between gap-3">
        <span className="flex min-w-0 items-center gap-2">
          <Caras c={c} />
          <span className="truncate text-[12px] text-ink-2">{cuantos(c)}</span>
        </span>
        <span className="inline-flex h-[42px] shrink-0 items-center gap-1.5 rounded-full bg-white px-4 text-[13px] font-extrabold text-[#0a0a0b] transition group-hover:gap-2.5">
          {abriendo ? 'Abriendo…' : 'Continuar'} <ArrowRight className="size-4" />
        </span>
      </span>
    </button>
  );
}

/** Fila de la lista: ícono, nombre, de quién es y cuántos, y cuándo cambió. */
function FilaCuaderno({ c, abriendo, deshabilitado, onEntrar }: PropsCuaderno) {
  const Icono = iconoCuaderno(c);
  return (
    <button type="button" onClick={onEntrar} disabled={deshabilitado} aria-label={`Entrar a ${c.nombre}`}
      className="foco flex min-h-16 w-full items-center gap-3 p-3 text-left transition hover:bg-surface-2 disabled:cursor-default">
      <span className="grid size-[42px] shrink-0 place-items-center rounded-[14px] bg-panel text-ink-2 shadow-card"><Icono className="size-5" /></span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-bold tracking-tight">{c.nombre}</span>
        <span className="block truncate text-[12px] text-muted">{deQuien(c)} · {cuantos(c)}</span>
      </span>
      <span className="shrink-0 text-[11.5px] text-muted">{abriendo ? 'Abriendo…' : c.ultimo_cambio ? cuando(c.ultimo_cambio) : ''}</span>
      <ChevronRight className="size-5 shrink-0 text-muted/70" aria-hidden />
    </button>
  );
}
