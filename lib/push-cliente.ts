// Notificaciones en este dispositivo: soporte, permiso y suscripción (Web Push con la llave pública VAPID).
// La suscripción se guarda en el servidor por cuaderno (POST /api/push/suscripcion).
import type { TipoAviso } from './avisos';

export type EstadoPush =
  | 'sin-soporte'      // el navegador no tiene notificaciones push
  | 'instalar-iphone'  // iPhone/iPad: solo funciona con la app agregada a la pantalla de inicio
  | 'bloqueado'        // la persona negó el permiso: se cambia en los ajustes del navegador
  | 'apagado'
  | 'activo';

const esIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const instalada = () => matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true;

async function registro(): Promise<ServiceWorkerRegistration> {
  return (await navigator.serviceWorker.getRegistration('/')) ?? navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' });
}

export async function suscripcionActual(): Promise<PushSubscription | null> {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) return null;
  const r = await navigator.serviceWorker.getRegistration('/');
  return (await r?.pushManager.getSubscription()) ?? null;
}

export async function estadoPush(): Promise<EstadoPush> {
  if (typeof window === 'undefined') return 'sin-soporte';
  if (esIOS() && !instalada()) return 'instalar-iphone';
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return 'sin-soporte';
  if (Notification.permission === 'denied') return 'bloqueado';
  return (await suscripcionActual()) ? 'activo' : 'apagado';
}

/** "BASE64URL" → bytes, para applicationServerKey. */
function llave(base64: string): Uint8Array<ArrayBuffer> {
  const relleno = '='.repeat((4 - (base64.length % 4)) % 4);
  const b = atob((base64 + relleno).replace(/-/g, '+').replace(/_/g, '/'));
  const out = new Uint8Array(new ArrayBuffer(b.length));
  for (let i = 0; i < b.length; i++) out[i] = b.charCodeAt(i);
  return out;
}

function nombreDispositivo(): string {
  const ua = navigator.userAgent;
  const so = /android/i.test(ua) ? 'Android' : esIOS() ? 'iPhone' : /windows/i.test(ua) ? 'Windows' : /mac/i.test(ua) ? 'Mac' : 'Otro';
  const nav = /edg\//i.test(ua) ? 'Edge' : /chrome|crios/i.test(ua) ? 'Chrome' : /firefox|fxios/i.test(ua) ? 'Firefox' : /safari/i.test(ua) ? 'Safari' : '';
  return [so, nav].filter(Boolean).join(' · ');
}

async function api(metodo: string, ruta: string, cuadernoId: number | undefined, cuerpo?: unknown) {
  const r = await fetch(`/api/push/${ruta}`, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', 'x-cuaderno': String(cuadernoId ?? '') },
    body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
  });
  const datos = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(datos.error ?? 'No se pudo completar');
  return datos;
}

/** Pide permiso (debe venir de un toque), suscribe este dispositivo y lo guarda en el cuaderno. */
export async function activarPush(cuadernoId: number | undefined, tipos: TipoAviso[]) {
  const publica = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  if (!publica) throw new Error('Falta configurar las notificaciones en el servidor');
  const permiso = await Notification.requestPermission();
  if (permiso !== 'granted') throw new Error(permiso === 'denied' ? 'Las notificaciones quedaron bloqueadas. Actívalas en los ajustes del navegador.' : 'No se dio permiso');
  const reg = await registro();
  await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription()) ?? await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: llave(publica) });
  await api('POST', 'suscripcion', cuadernoId, { suscripcion: sub.toJSON(), tipos, dispositivo: nombreDispositivo() });
}

/** Quita las notificaciones de este dispositivo en el cuaderno (y la suscripción del navegador). */
export async function desactivarPush(cuadernoId: number | undefined) {
  const sub = await suscripcionActual();
  if (!sub) return;
  await api('DELETE', 'suscripcion', cuadernoId, { endpoint: sub.endpoint }).catch(() => {});
  await sub.unsubscribe();
}

export async function tiposGuardados(cuadernoId: number | undefined): Promise<TipoAviso[] | null> {
  const sub = await suscripcionActual();
  if (!sub) return null;
  const r = await fetch(`/api/push/suscripcion?endpoint=${encodeURIComponent(sub.endpoint)}`, { headers: { 'x-cuaderno': String(cuadernoId ?? '') } });
  const d = await r.json().catch(() => ({}));
  return r.ok ? d.tipos ?? null : null;
}

export async function guardarTipos(cuadernoId: number | undefined, tipos: TipoAviso[]) {
  const sub = await suscripcionActual();
  if (sub) await api('PATCH', 'suscripcion', cuadernoId, { endpoint: sub.endpoint, tipos });
}

export async function probarPush(cuadernoId: number | undefined) {
  const sub = await suscripcionActual();
  if (!sub) throw new Error('Activa primero las notificaciones');
  await api('POST', 'probar', cuadernoId, { endpoint: sub.endpoint });
}
