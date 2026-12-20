// Envío de notificaciones (Web Push con llaves VAPID). Las suscripciones viven en push_suscripciones
// (solo el servidor las ve) y cada aviso enviado queda en push_enviados para no repetirlo.
import webpush, { WebPushError } from 'web-push';
import { avisoPedidos, avisoRegistrar, avisosManana, TIPOS_AVISO, type Aviso, type TipoAviso } from '../avisos';
import { conSigno } from '../formato';
import { hoyNegocio, porCobrar } from '../pedidos';
import { enCuaderno, ejecutar, todas, una } from './db';
import { listarPedidos } from './negocio';
import { leerEstado } from './repo';

type Suscripcion = { id: number; cuaderno_id: number; usuario_id: string; endpoint: string; p256dh: string; auth: string; tipos: string[] };

let listo = false;
function configurar() {
  if (listo) return true;
  const publica = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privada = process.env.VAPID_PRIVATE_KEY;
  if (!publica || !privada) return false;
  webpush.setVapidDetails(process.env.VAPID_SUBJECT || 'https://finn-app-finanzas-personales.vercel.app', publica, privada);
  listo = true;
  return true;
}

export const tiposValidos = (v: unknown): TipoAviso[] =>
  Array.isArray(v) ? TIPOS_AVISO.filter(t => v.includes(t)) : [...TIPOS_AVISO];

/** Lo que recibe el service worker (public/sw.js). */
function carga(a: Aviso, cuadernoId: number) {
  return JSON.stringify({
    titulo: a.titulo, cuerpo: a.cuerpo, url: a.url, tag: a.clave, acciones: a.acciones ?? [],
    datos: { cuaderno: cuadernoId, clave: a.clave, registro: a.registro ?? null },
  });
}

/**
 * Manda un aviso a una suscripción si no se le había mandado (por su clave). Devuelve si salió.
 * Si el celular ya no acepta avisos (desinstaló la app o quitó el permiso), se borra la suscripción.
 */
export async function enviar(s: Suscripcion, a: Aviso, repetible = false): Promise<boolean> {
  if (!configurar()) return false;
  if (!repetible) {
    const nueva = await una<{ clave: string }>(
      'INSERT INTO push_enviados (suscripcion_id, clave) VALUES (?, ?) ON CONFLICT DO NOTHING RETURNING clave', s.id, a.clave);
    if (!nueva) return false;
  }
  try {
    await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, carga(a, s.cuaderno_id),
      { TTL: 60 * 60 * 20, urgency: a.tipo === 'pagos' || a.tipo === 'movimientos' ? 'high' : 'normal' });
    return true;
  } catch (e) {
    if (e instanceof WebPushError && (e.statusCode === 404 || e.statusCode === 410)) {
      await ejecutar('DELETE FROM push_suscripciones WHERE id = ?', s.id);
    } else {
      console.error('[push]', e instanceof Error ? e.message : e);
      // Que se pueda reintentar en la próxima corrida
      if (!repetible) await ejecutar('DELETE FROM push_enviados WHERE suscripcion_id = ? AND clave = ?', s.id, a.clave);
    }
    return false;
  }
}

const SUSCRIPCION = 'SELECT id, cuaderno_id, usuario_id::text AS usuario_id, endpoint, p256dh, auth, tipos FROM push_suscripciones';

/** Aviso inmediato a las demás personas del cuaderno cuando alguien registra un movimiento. */
export async function avisarMovimiento(cuadernoId: number, autor: { id: string; nombre: string }, m: Record<string, unknown>) {
  if (!configurar()) return;
  const subs = await todas<Suscripcion>(`${SUSCRIPCION} WHERE cuaderno_id = ? AND usuario_id <> ? AND 'movimientos' = ANY(tipos)`, cuadernoId, autor.id);
  if (!subs.length) return;
  const tipo = m.tipo === 'ingreso' ? 'ingreso' : 'egreso';
  const valor = Number(m.valor) || 0;
  const nombre = autor.nombre.split(/\s+/)[0] || 'Alguien';
  const aviso: Aviso = {
    tipo: 'movimientos', clave: `mov:${Date.now()}:${Math.random().toString(36).slice(2, 8)}`,
    titulo: `${nombre} registró ${conSigno(valor, tipo)}`,
    cuerpo: [m.descripcion, m.categoria].filter(Boolean).join(' · ') || (tipo === 'ingreso' ? 'Un ingreso' : 'Un gasto'),
    url: '/movimientos',
  };
  await Promise.all(subs.map(s => enviar(s, aviso, true)));
}

/** Aviso de prueba a una suscripción de la persona. */
export async function avisoDePrueba(usuarioId: string, endpoint: string, cuadernoId: number) {
  if (!configurar()) throw new Error('Faltan las llaves de notificaciones en el servidor (VAPID)');
  const s = await una<Suscripcion>(`${SUSCRIPCION} WHERE usuario_id = ? AND endpoint = ? AND cuaderno_id = ?`, usuarioId, endpoint, cuadernoId);
  if (!s) throw new Error('Este dispositivo no tiene las notificaciones activas');
  const ok = await enviar(s, { tipo: 'resumen', clave: 'prueba', titulo: 'Las notificaciones funcionan ✓', cuerpo: 'Así te avisaremos de pagos, presupuesto y más.', url: '/' }, true);
  if (!ok) throw new Error('No se pudo enviar. Vuelve a activar las notificaciones en este dispositivo.');
}

/** Corrida programada: 'manana' (7:00 a. m.) o 'noche' (8:00 p. m.), hora Colombia. Devuelve cuántos avisos salieron. */
export async function corridaProgramada(momento: 'manana' | 'noche'): Promise<{ cuadernos: number; enviados: number }> {
  if (!configurar()) throw new Error('Faltan las llaves VAPID');
  const hoy = hoyNegocio();
  // Lo enviado hace más de 60 días ya no evita repetidos: se limpia
  await ejecutar(`DELETE FROM push_enviados WHERE enviado < now() - interval '60 days'`);
  const subs = await todas<Suscripcion>(SUSCRIPCION);
  const porCuaderno = new Map<number, Suscripcion[]>();
  for (const s of subs) porCuaderno.set(s.cuaderno_id, [...(porCuaderno.get(s.cuaderno_id) ?? []), s]);

  let enviados = 0;
  for (const [cuadernoId, lista] of porCuaderno) {
    try {
      const cuaderno = await una<{ nombre: string; tipo: string }>('SELECT nombre, tipo FROM cuadernos WHERE id = ?', cuadernoId);
      if (!cuaderno) continue;
      const negocio = cuaderno.tipo === 'negocio';
      const estado = { ...(await enCuaderno(cuadernoId, leerEstado)), cuaderno: { id: cuadernoId, nombre: cuaderno.nombre, icono: null, permiso: 'lector' as const, tipo: cuaderno.tipo as 'hogar' } };
      const avisos: Aviso[] = [];
      if (momento === 'manana') {
        if (!negocio) avisos.push(...avisosManana(estado, hoy));
        else {
          const { pedidos } = await enCuaderno(cuadernoId, () => listarPedidos(null));
          const viejos = pedidos.filter(p => !p.cancelado && porCobrar(p) > 0 && hoyNegocio(new Date(p.creado)) < hoy);
          const a = avisoPedidos(hoy, { cantidad: viejos.length, total: viejos.reduce((s, p) => s + porCobrar(p), 0) });
          if (a) avisos.push(a);
        }
      } else {
        const creados = estado.movimientos.filter(m => m.creado && hoyNegocio(new Date(m.creado)) === hoy).length;
        const a = avisoRegistrar(estado, hoy, creados, negocio);
        if (a) avisos.push(a);
      }
      for (const s of lista) {
        for (const a of avisos) if (s.tipos.includes(a.tipo) && await enviar(s, a)) enviados++;
      }
    } catch (e) {
      console.error(`[push] cuaderno ${cuadernoId}:`, e instanceof Error ? e.message : e);
    }
  }
  return { cuadernos: porCuaderno.size, enviados };
}
