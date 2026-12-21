'use client';
// Ajustes → tu cuenta, el cuaderno actual y las personas que tienen acceso a él (con su permiso).
import {
  BookOpen, Check, Copy, Eye, History, KeyRound, Link2, LogOut, Mail, Pencil, Send, Share2, ShieldCheck, Trash2, UserMinus, UserPlus, UserRoundCheck, X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { iniciales, primerNombre } from '@/lib/miembros';
import type { Invitacion, Miembro, Permiso } from '@/lib/tipos';
import { useDatos } from './proveedor';
import { BotonAcento, BotonSecundario, PastillaSuave, cx } from './ui/botones';
import { Campo, Entrada } from './ui/campos';
import { Insignia } from './ui/datos';
import { Tarjeta } from './ui/estructura';
import { Hoja } from './ui/hoja';
import { Segmentado } from './ui/segmentado';

export const PERMISOS: Record<Permiso, { titulo: string; texto: string }> = {
  propietario: { titulo: 'Propietario', texto: 'Ve y edita todo, invita personas y cambia sus permisos.' },
  editor: { titulo: 'Puede editar', texto: 'Ve todo y puede registrar y cambiar datos (lectura y escritura).' },
  lector: { titulo: 'Solo ver', texto: 'Ve todo, pero no puede cambiar nada (solo lectura).' },
};

/** Círculo con las iniciales de una persona. */
export function Avatar({ nombre, className, apagado }: { nombre: string; className?: string; apagado?: boolean }) {
  return (
    // El tamaño y la letra por defecto solo si no llegan en className (dos size-* chocarían)
    <span aria-hidden className={cx('grid shrink-0 place-items-center rounded-full font-bold',
      !className?.includes('size-') && 'size-10', !className?.includes('text-[') && 'text-[13px]',
      apagado ? 'bg-surface-2 text-muted' : 'bg-ink text-on-ink', className)}>
      {iniciales(nombre)}
    </span>
  );
}

export function InsigniaPermiso({ permiso }: { permiso: Permiso }) {
  if (permiso === 'propietario') return <Insignia tono="accent"><ShieldCheck className="size-3" /> Propietario</Insignia>;
  if (permiso === 'editor') return <Insignia><Pencil className="size-3" /> Puede editar</Insignia>;
  return <Insignia><Eye className="size-3" /> Solo ver</Insignia>;
}

/* ---------------- Tu cuenta ---------------- */
type EdicionCuenta = { tipo: 'nombre' | 'contrasena'; m: Miembro };

/** Perfil al tope de Ajustes: avatar grande, nombre, correo y «Editar perfil», que despliega nombre, contraseña y cerrar sesión. */
export function PerfilCuenta() {
  const { estado, cerrarSesion } = useDatos();
  const [edicion, setEdicion] = useState<EdicionCuenta | null>(null);
  const [abierto, setAbierto] = useState(false);
  const yo = estado.miembros.find(m => m.usuario_id === estado.yo);
  if (!yo) return null;
  return (
    <div className="flex flex-col items-center text-center">
      <Avatar nombre={yo.nombre} className="size-[72px] text-[22px]" />
      <p className="mt-3 max-w-full truncate text-[22px] leading-tight font-bold tracking-[-0.02em]">{yo.nombre}</p>
      <p className="max-w-full truncate text-[13px] text-muted">{yo.correo}</p>
      <button type="button" onClick={() => setAbierto(a => !a)} aria-expanded={abierto}
        className="foco mt-3 inline-flex h-10 items-center gap-1.5 rounded-full bg-surface px-4 text-[13px] font-bold transition hover:bg-surface-2 active:scale-[0.97]">
        {abierto ? 'Listo' : 'Editar perfil'}
      </button>
      {abierto && (
        <div className="paso-entra-der mt-3 flex flex-wrap justify-center gap-2">
          <PastillaSuave icono={Pencil} tono="neutro" onClick={() => setEdicion({ tipo: 'nombre', m: yo })}>Cambiar nombre</PastillaSuave>
          <PastillaSuave icono={KeyRound} tono="neutro" onClick={() => setEdicion({ tipo: 'contrasena', m: yo })}>Cambiar contraseña</PastillaSuave>
          <PastillaSuave icono={LogOut} tono="neutro" onClick={() => { if (confirm('¿Cerrar sesión en este dispositivo?')) cerrarSesion(); }}>Cerrar sesión</PastillaSuave>
        </div>
      )}
      <HojaCuenta edicion={edicion} onCerrar={() => setEdicion(null)} />
    </div>
  );
}

/** Cambiar el nombre propio o poner una contraseña nueva (la propia, o la de otro si administras la app). */
function HojaCuenta({ edicion, onCerrar }: { edicion: EdicionCuenta | null; onCerrar: () => void }) {
  const { estado, actualizarMiembro, avisar } = useDatos();
  const [nombre, setNombre] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [enviando, setEnviando] = useState(false);
  useEffect(() => {
    if (!edicion) return;
    setNombre(edicion.m.nombre);
    setContrasena('');
  }, [edicion]);
  const esYo = edicion?.m.usuario_id === estado.yo;
  const titulo = !edicion ? '' : edicion.tipo === 'nombre' ? 'Cambiar tu nombre' : esYo ? 'Cambiar tu contraseña' : `Contraseña nueva para ${edicion.m.nombre}`;

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    if (!edicion) return;
    if (edicion.tipo === 'contrasena' && contrasena.length < 8) return avisar('La contraseña debe tener al menos 8 caracteres');
    setEnviando(true);
    try {
      if (edicion.tipo === 'nombre') await actualizarMiembro(edicion.m.usuario_id, { nombre: nombre.trim() });
      else await actualizarMiembro(edicion.m.usuario_id, { contrasena });
      avisar(edicion.tipo === 'nombre' ? 'Nombre actualizado' : esYo ? 'Contraseña cambiada' : `Contraseña nueva para ${edicion.m.nombre}: compártesela en persona`);
      onCerrar();
    } catch { /* el aviso ya se mostró */ } finally {
      setEnviando(false);
    }
  }

  return (
    <Hoja siempreActiva abierta={!!edicion} onCerrar={onCerrar} titulo={titulo}
      pie={<BotonAcento type="submit" form="form-cuenta" className="w-full" disabled={enviando}>{enviando ? 'Guardando…' : 'Guardar'}</BotonAcento>}>
      <form id="form-cuenta" onSubmit={guardar} className="flex flex-col gap-4">
        {edicion?.tipo === 'nombre' ? (
          <Campo etiqueta="Nombre" htmlFor="cu-nombre">
            <Entrada id="cu-nombre" value={nombre} onChange={e => setNombre(e.target.value)} maxLength={60} autoFocus required />
          </Campo>
        ) : (
          <Campo etiqueta="Contraseña nueva" htmlFor="cu-contrasena" ayuda="Mínimo 8 caracteres.">
            <Entrada id="cu-contrasena" type="text" autoComplete="new-password" value={contrasena} onChange={e => setContrasena(e.target.value)} autoFocus required minLength={8} />
          </Campo>
        )}
      </form>
    </Hoja>
  );
}

/* ---------------- Invitar a la app ---------------- */
/**
 * Invitar a alguien nuevo a la app (no a un cuaderno): se copia un enlace y la persona crea su cuenta
 * con su nombre, correo y contraseña. Tendrá sus propios cuadernos; no ve los tuyos.
 */
export function TarjetaInvitarApp({ plana }: { plana?: boolean } = {}) {
  const { estado, avisar } = useDatos();
  const [enlace, setEnlace] = useState('');
  const [creando, setCreando] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const yo = estado.miembros.find(m => m.usuario_id === estado.yo);
  const mensaje = (url: string) => `${yo ? primerNombre(yo.nombre) : 'Te'} te invitó a FinnApp, una app de finanzas personales y negocios para organizar el presupuesto, los gastos y las metas. Crea tu cuenta con este enlace: ${url}`;
  const puedeCompartir = typeof navigator !== 'undefined' && 'share' in navigator;

  const pedir = async () => {
    const r = await fetch('/api/auth/enlace', { method: 'POST' });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || 'No se pudo crear el enlace');
    return d.enlace as string;
  };

  /** Crea un enlace nuevo y lo copia. En iPhone el portapapeles debe pedirse en el mismo toque: se le pasa la promesa. */
  async function copiarNuevo() {
    setCreando(true);
    const promesa = pedir();
    try {
      if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
        await navigator.clipboard.write([new ClipboardItem({ 'text/plain': promesa.then(u => new Blob([u], { type: 'text/plain' })) })]);
      } else {
        await navigator.clipboard.writeText(await promesa);
      }
      setEnlace(await promesa);
      setCopiado(true);
      avisar('Enlace copiado: pégalo en WhatsApp o donde quieras');
    } catch {
      try {
        setEnlace(await promesa);
        setCopiado(false);
        avisar('Enlace listo: cópialo o compártelo desde aquí');
      } catch (err) {
        avisar(err instanceof Error ? err.message : 'No se pudo crear el enlace');
      }
    } finally {
      setCreando(false);
    }
  }

  return (
    <Tarjeta plana={plana} titulo="Invitar a la app" subtitulo="Para que alguien nuevo cree su propia cuenta">
      {!enlace ? (
        <>
          <BotonAcento className="w-full" onClick={copiarNuevo} disabled={creando}>
            <Link2 /> {creando ? 'Creando enlace…' : 'Copiar enlace de invitación'}
          </BotonAcento>
          <p className="mt-3 text-[12px] text-muted">
            Quien lo abra escribe su nombre, correo y contraseña. Tendrá sus propios cuadernos y no verá los tuyos (para compartirle uno, usa «Personas en este cuaderno»).
          </p>
        </>
      ) : (
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2 rounded-2xl bg-surface-2 p-3">
            <p className="min-w-0 flex-1 truncate text-[13px] text-ink-2">{enlace}</p>
            <PastillaSuave icono={copiado ? Check : Copy} tono="neutro" onClick={async () => {
              try { await navigator.clipboard.writeText(enlace); setCopiado(true); avisar('Enlace copiado'); } catch { avisar('No se pudo copiar: selecciónalo y cópialo'); }
            }}>{copiado ? 'Copiado' : 'Copiar'}</PastillaSuave>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <BotonSecundario className="w-full" onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(mensaje(enlace))}`, '_blank', 'noopener')}><Send /> WhatsApp</BotonSecundario>
            {puedeCompartir
              ? <BotonSecundario className="w-full" onClick={() => navigator.share({ title: 'FinnApp', text: mensaje(enlace) }).catch(() => {})}><Share2 /> Compartir…</BotonSecundario>
              : <BotonSecundario className="w-full" onClick={() => { window.location.href = `mailto:?subject=${encodeURIComponent('Te invito a FinnApp')}&body=${encodeURIComponent(mensaje(enlace))}`; }}><Mail /> Correo</BotonSecundario>}
          </div>
          <p className="text-[12px] text-muted">Cada enlace sirve para una persona y vence en 7 días.</p>
          <PastillaSuave icono={Link2} tono="neutro" className="self-start" onClick={copiarNuevo} disabled={creando}>
            {creando ? 'Creando…' : 'Copiar otro enlace (para otra persona)'}
          </PastillaSuave>
        </div>
      )}
    </Tarjeta>
  );
}

/* ---------------- Este cuaderno ---------------- */
export function TarjetaCuaderno({ plana }: { plana?: boolean } = {}) {
  const { estado, esPropietario, editarCuaderno, eliminarCuaderno, salirDelCuaderno, cambiarDeCuaderno, avisar } = useDatos();
  const [renombrar, setRenombrar] = useState(false);
  const [nombre, setNombre] = useState('');
  const c = estado.cuaderno;
  if (!c) return null;

  return (
    <Tarjeta plana={plana} titulo="Este cuaderno" subtitulo="Cada cuaderno tiene sus propios datos y su propia gente">
      {/* Plana (fila de Ajustes): el nombre y la actividad ya están en la fila y en la lista */}
      {!plana && (
        <div className="mb-4 flex items-center gap-3">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-accent-soft text-accent-strong"><BookOpen className="size-6" /></span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-semibold">{c.nombre}</p>
            <div className="mt-1"><InsigniaPermiso permiso={c.permiso} /></div>
          </div>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <PastillaSuave icono={BookOpen} onClick={cambiarDeCuaderno}>Cambiar de cuaderno</PastillaSuave>
        {!plana && <PastillaSuave icono={History} tono="neutro" href="/actividad">Actividad</PastillaSuave>}
        {esPropietario && <PastillaSuave icono={Pencil} tono="neutro" onClick={() => { setNombre(c.nombre); setRenombrar(true); }}>Cambiar nombre</PastillaSuave>}
        {!esPropietario && (
          <PastillaSuave icono={LogOut} tono="neutro" onClick={async () => {
            if (!confirm(`¿Salir de «${c.nombre}»? Dejarás de verlo hasta que te vuelvan a invitar.`)) return;
            await salirDelCuaderno().catch(() => {});
          }}>Salir del cuaderno</PastillaSuave>
        )}
        {esPropietario && (
          <PastillaSuave icono={Trash2} tono="neg" onClick={async () => {
            const escrito = prompt(`Esto borra «${c.nombre}» con todo su presupuesto, movimientos, metas y listas, para todas las personas. No se puede deshacer.\n\nEscribe el nombre del cuaderno para confirmar:`);
            if (escrito === null) return;
            if (escrito.trim() !== c.nombre) return avisar('El nombre no coincide: no se borró nada');
            await eliminarCuaderno().catch(() => {});
          }}>Eliminar cuaderno</PastillaSuave>
        )}
      </div>
      <Hoja abierta={renombrar} onCerrar={() => setRenombrar(false)} titulo="Nombre del cuaderno" siempreActiva
        pie={<BotonAcento type="submit" form="form-cuaderno" className="w-full">Guardar</BotonAcento>}>
        <form id="form-cuaderno" onSubmit={async e => {
          e.preventDefault();
          if (!nombre.trim()) return avisar('Escribe el nombre');
          await editarCuaderno({ nombre: nombre.trim() }).then(() => { avisar('Nombre actualizado'); setRenombrar(false); }).catch(() => {});
        }}>
          <Campo etiqueta="Nombre" htmlFor="cd-nombre">
            <Entrada id="cd-nombre" value={nombre} onChange={e => setNombre(e.target.value)} maxLength={60} autoFocus placeholder="Ej: Hogar, Viaje a Europa, Negocio" />
          </Campo>
        </form>
      </Hoja>
    </Tarjeta>
  );
}

/* ---------------- Personas en este cuaderno ---------------- */
const enlaceDe = (inv: Pick<Invitacion, 'token'>) => `${location.origin}/invitacion/${inv.token}`;

export function TarjetaPersonas({ plana }: { plana?: boolean } = {}) {
  const { estado, esPropietario, cambiarPersona, cancelarInvitacion, avisar } = useDatos();
  const [invitando, setInvitando] = useState(false);
  const [editando, setEditando] = useState<Miembro | null>(null);
  const [compartir, setCompartir] = useState<Invitacion | null>(null);
  const [contrasena, setContrasena] = useState<{ tipo: 'contrasena'; m: Miembro } | null>(null);
  const yo = estado.miembros.find(m => m.usuario_id === estado.yo);
  const adminApp = yo?.rol === 'admin';
  const activos = estado.miembros.filter(m => m.activo);
  const fuera = estado.miembros.filter(m => !m.activo);
  const invitaciones = estado.invitaciones ?? [];

  return (
    <Tarjeta
      plana={plana}
      titulo="Personas en este cuaderno"
      subtitulo={esPropietario ? 'Invita a quien quieras y decide si puede editar o solo ver' : 'Quiénes ven este cuaderno'}
      accion={esPropietario ? <PastillaSuave icono={UserPlus} onClick={() => setInvitando(true)}>Invitar</PastillaSuave> : undefined}
    >
      <ul className="flex flex-col divide-y divide-line">
        {[...activos, ...fuera].map(m => {
          const esYo = m.usuario_id === estado.yo;
          return (
            <li key={m.usuario_id} className="flex items-center gap-3 py-2.5">
              <Avatar nombre={m.nombre} apagado={!m.activo} />
              <div className="min-w-0 flex-1">
                <p className={cx('truncate text-[14px] font-semibold', !m.activo && 'text-muted')}>
                  {m.nombre}{esYo && <span className="font-normal text-muted"> (tú)</span>}
                </p>
                <p className="truncate text-[12px] text-muted">{m.correo}</p>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {m.activo ? <InsigniaPermiso permiso={m.permiso} /> : <Insignia>Ya no está en el cuaderno</Insignia>}
                </div>
              </div>
              {!esYo && (esPropietario || (adminApp && m.activo)) && (
                <div className="flex shrink-0 flex-col items-end gap-1.5">
                  {esPropietario && m.activo && <PastillaSuave icono={Pencil} tono="neutro" onClick={() => setEditando(m)} aria-label={`Cambiar permiso de ${m.nombre}`}>Permiso</PastillaSuave>}
                  {esPropietario && !m.activo && (
                    <PastillaSuave icono={UserRoundCheck} tono="neutro" onClick={() => cambiarPersona(m.usuario_id, { activo: true }).then(() => avisar(`${m.nombre} vuelve al cuaderno`)).catch(() => {})}>Devolver acceso</PastillaSuave>
                  )}
                  {adminApp && m.activo && <PastillaSuave icono={KeyRound} tono="neutro" onClick={() => setContrasena({ tipo: 'contrasena', m })} aria-label={`Contraseña nueva para ${m.nombre}`}>Contraseña</PastillaSuave>}
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {esPropietario && invitaciones.length > 0 && (
        <div className="mt-3 border-t border-line pt-3">
          <p className="mb-1 text-[12px] font-semibold text-muted">Invitaciones pendientes</p>
          <ul className="flex flex-col divide-y divide-line">
            {invitaciones.map(i => (
              <li key={i.id} className="flex items-center gap-3 py-2.5">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface-2 text-muted"><Mail className="size-4" /></span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-semibold">{i.correo}</p>
                  <div className="mt-1"><InsigniaPermiso permiso={i.permiso} /></div>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1.5">
                  <PastillaSuave icono={Send} onClick={() => setCompartir(i)}>Enviar</PastillaSuave>
                  <PastillaSuave icono={X} tono="neutro" aria-label={`Cancelar la invitación de ${i.correo}`}
                    onClick={() => { if (confirm(`¿Cancelar la invitación de ${i.correo}? El enlace dejará de funcionar.`)) cancelarInvitacion(i.id).catch(() => {}); }}>Cancelar</PastillaSuave>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {esPropietario && activos.length === 1 && !invitaciones.length && (
        <p className="mt-3 rounded-2xl bg-surface-2 p-3 text-[12px] text-ink-2">
          Invita a tu pareja, familia o a quien te ayude con las finanzas. Cada cambio queda con el nombre de quien lo hizo.
        </p>
      )}

      <HojaInvitar abierta={invitando} onCerrar={() => setInvitando(false)} onCreada={i => { setInvitando(false); setCompartir(i); }} />
      <HojaPermiso persona={editando} onCerrar={() => setEditando(null)} />
      <HojaCompartir invitacion={compartir} onCerrar={() => setCompartir(null)} />
      <HojaCuenta edicion={contrasena} onCerrar={() => setContrasena(null)} />
    </Tarjeta>
  );
}

/** Invitar por correo con permiso de editar o solo ver. */
function HojaInvitar({ abierta, onCerrar, onCreada }: { abierta: boolean; onCerrar: () => void; onCreada: (i: Invitacion) => void }) {
  const { estado, invitar, avisar } = useDatos();
  const [correo, setCorreo] = useState('');
  const [permiso, setPermiso] = useState<Exclude<Permiso, 'propietario'>>('editor');
  const [enviando, setEnviando] = useState(false);
  useEffect(() => { if (abierta) { setCorreo(''); setPermiso('editor'); } }, [abierta]);

  async function crear(e: React.FormEvent) {
    e.preventDefault();
    const c = correo.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c)) return avisar('Escribe un correo válido');
    setEnviando(true);
    try {
      await invitar(c, permiso);
      // El estado nuevo trae la invitación con su enlace: HojaCompartir la busca por correo
      onCreada({ id: 0, correo: c, permiso, token: '', creado: '', vence: '', invitado_por: null });
    } catch { /* aviso ya mostrado */ } finally {
      setEnviando(false);
    }
  }

  return (
    <Hoja siempreActiva abierta={abierta} onCerrar={onCerrar} titulo={`Invitar a «${estado.cuaderno?.nombre ?? 'este cuaderno'}»`}
      subtitulo="Se crea un enlace personal para esa persona. Lo envías por correo, WhatsApp o como prefieras."
      pie={<BotonAcento type="submit" form="form-invitar" className="w-full" disabled={enviando}>{enviando ? 'Creando…' : 'Crear invitación'}</BotonAcento>}>
      <form id="form-invitar" onSubmit={crear} className="flex flex-col gap-4">
        <Campo etiqueta="Correo de la persona" htmlFor="inv-correo">
          <Entrada id="inv-correo" type="email" inputMode="email" autoComplete="off" value={correo} onChange={e => setCorreo(e.target.value)} placeholder="maria@correo.com" autoFocus required />
        </Campo>
        <Campo etiqueta="¿Qué podrá hacer?">
          <Segmentado etiqueta="Permiso" valor={permiso} onChange={setPermiso} opciones={[
            { valor: 'editor', etiqueta: 'Ver y editar' },
            { valor: 'lector', etiqueta: 'Solo ver' },
          ]} />
        </Campo>
        <p className="text-[12px] text-muted">{PERMISOS[permiso].texto} Si ya tiene cuenta, también verá la invitación al entrar a la app.</p>
      </form>
    </Hoja>
  );
}

/** Cambiar el permiso de alguien o quitarlo del cuaderno. */
function HojaPermiso({ persona, onCerrar }: { persona: Miembro | null; onCerrar: () => void }) {
  const { cambiarPersona, avisar } = useDatos();
  const [permiso, setPermiso] = useState<Permiso>('editor');
  useEffect(() => { if (persona) setPermiso(persona.permiso); }, [persona]);
  if (!persona) return <Hoja abierta={false} onCerrar={onCerrar} titulo=""><span /></Hoja>;
  return (
    <Hoja siempreActiva abierta={!!persona} onCerrar={onCerrar} titulo={`Permiso de ${primerNombre(persona.nombre)}`} subtitulo={persona.correo}
      pie={
        <div className="flex gap-2">
          <BotonSecundario className="px-4 text-neg-text" aria-label={`Quitar a ${persona.nombre} del cuaderno`} onClick={async () => {
            if (!confirm(`¿Quitar a ${persona.nombre} de este cuaderno? Dejará de verlo; sus registros conservan su nombre.`)) return;
            await cambiarPersona(persona.usuario_id, { activo: false }).then(() => { avisar(`${persona.nombre} ya no está en el cuaderno`); onCerrar(); }).catch(() => {});
          }}><UserMinus /></BotonSecundario>
          <BotonAcento className="flex-1" onClick={async () => {
            await cambiarPersona(persona.usuario_id, { permiso }).then(() => { avisar('Permiso actualizado'); onCerrar(); }).catch(() => {});
          }}>Guardar</BotonAcento>
        </div>
      }>
      <div role="radiogroup" aria-label="Permiso" className="flex flex-col gap-2">
        {(['editor', 'lector', 'propietario'] as Permiso[]).map(p => {
          const on = permiso === p;
          return (
            <button key={p} type="button" role="radio" aria-checked={on} onClick={() => setPermiso(p)}
              className={cx('foco flex w-full items-start gap-3 rounded-2xl p-3 text-left transition', on ? 'bg-accent-soft ring-2 ring-accent' : 'bg-surface-2 hover:bg-surface-3')}>
              <span className={cx('mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border-2', on ? 'border-accent-fill bg-accent-fill text-accent-ink' : 'border-line bg-surface')}>
                {on && <Check className="size-3" strokeWidth={3} />}
              </span>
              <span>
                <span className="block text-[14px] font-semibold">{PERMISOS[p].titulo}</span>
                <span className="block text-[12px] text-muted">{PERMISOS[p].texto}</span>
              </span>
            </button>
          );
        })}
      </div>
    </Hoja>
  );
}

/** Enviar el enlace de una invitación: correo (abre el programa de correo), WhatsApp, compartir o copiar. */
function HojaCompartir({ invitacion, onCerrar }: { invitacion: Invitacion | null; onCerrar: () => void }) {
  const { estado, avisar } = useDatos();
  const [copiado, setCopiado] = useState(false);
  // Al crearla, el token llega con el estado nuevo: se busca por correo
  const inv = invitacion && (invitacion.token ? invitacion : estado.invitaciones?.find(i => i.correo === invitacion.correo));
  useEffect(() => setCopiado(false), [invitacion]);
  if (!inv) return <Hoja abierta={false} onCerrar={onCerrar} titulo=""><span /></Hoja>;
  const enlace = enlaceDe(inv);
  const yo = estado.miembros.find(m => m.usuario_id === estado.yo);
  const cuaderno = estado.cuaderno?.nombre ?? 'mi cuaderno';
  const mensaje = `Hola: ${yo ? primerNombre(yo.nombre) : 'Te'} te invitó a «${cuaderno}» en FinnApp (${PERMISOS[inv.permiso].titulo.toLowerCase()}). Entra con este enlace para unirte: ${enlace}`;
  const asunto = `Invitación a «${cuaderno}» en FinnApp`;
  const puedeCompartir = typeof navigator !== 'undefined' && 'share' in navigator;

  return (
    <Hoja siempreActiva abierta={!!invitacion} onCerrar={onCerrar} titulo="Enviar la invitación"
      subtitulo={`Para ${inv.correo} · ${PERMISOS[inv.permiso].titulo}. El enlace vence en 14 días y solo sirve para ese correo.`}>
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2 rounded-2xl bg-surface-2 p-3">
          <p className="min-w-0 flex-1 truncate text-[13px] text-ink-2">{enlace}</p>
          <PastillaSuave icono={copiado ? Check : Copy} tono="neutro" onClick={async () => {
            try { await navigator.clipboard.writeText(enlace); setCopiado(true); avisar('Enlace copiado'); } catch { avisar('No se pudo copiar: selecciónalo y cópialo'); }
          }}>{copiado ? 'Copiado' : 'Copiar'}</PastillaSuave>
        </div>
        <BotonAcento className="w-full" onClick={() => { window.location.href = `mailto:${inv.correo}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(mensaje)}`; }}>
          <Mail /> Enviar por correo
        </BotonAcento>
        <BotonSecundario className="w-full" onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(mensaje)}`, '_blank', 'noopener')}>
          <Send /> Enviar por WhatsApp
        </BotonSecundario>
        {puedeCompartir && (
          <BotonSecundario className="w-full" onClick={() => navigator.share({ title: asunto, text: mensaje }).catch(() => {})}><Share2 /> Compartir…</BotonSecundario>
        )}
        <p className="text-[12px] text-muted">
          Al abrirlo, la persona crea su cuenta (o entra con la que tiene) y queda en el cuaderno. Puedes volver a enviarlo desde «Invitaciones pendientes».
        </p>
      </div>
    </Hoja>
  );
}
