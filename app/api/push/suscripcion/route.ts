// Activar, ajustar o quitar las notificaciones de este dispositivo en el cuaderno actual.
import { cuerpo, conCuaderno, json } from '@/lib/servidor/http';
import { ejecutar, una } from '@/lib/servidor/db';
import { tiposValidos } from '@/lib/servidor/avisos';

const texto = (v: unknown, max = 600) => (typeof v === 'string' ? v.slice(0, max) : '');

/** Tipos de aviso activos de este dispositivo (o null si no está suscrito). */
export async function GET(req: Request) {
  const endpoint = new URL(req.url).searchParams.get('endpoint') ?? '';
  return conCuaderno(async (q, c) => {
    const s = await una<{ tipos: string[] }>('SELECT tipos FROM push_suscripciones WHERE endpoint = ? AND cuaderno_id = ? AND usuario_id = ?', endpoint, c.id, q.id);
    return json({ tipos: s?.tipos ?? null });
  });
}

export async function POST(req: Request) {
  const b = await cuerpo(req);
  return conCuaderno(async (q, c) => {
    const sub = (b.suscripcion ?? {}) as { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } };
    const endpoint = texto(sub.endpoint, 1000);
    if (!/^https:\/\//.test(endpoint) || !sub.keys?.p256dh || !sub.keys?.auth) throw new Error('Suscripción no válida');
    await ejecutar(`INSERT INTO push_suscripciones (cuaderno_id, usuario_id, endpoint, p256dh, auth, tipos, dispositivo)
      VALUES (?, ?, ?, ?, ?, ?::text[], ?)
      ON CONFLICT (endpoint, cuaderno_id) DO UPDATE SET usuario_id = excluded.usuario_id, p256dh = excluded.p256dh, auth = excluded.auth,
        tipos = excluded.tipos, dispositivo = excluded.dispositivo`,
      c.id, q.id, endpoint, texto(sub.keys.p256dh, 200), texto(sub.keys.auth, 100), `{${tiposValidos(b.tipos).join(',')}}`, texto(b.dispositivo, 120) || null);
    return json({ ok: true });
  });
}

export async function PATCH(req: Request) {
  const b = await cuerpo(req);
  return conCuaderno(async (q, c) => {
    await ejecutar('UPDATE push_suscripciones SET tipos = ?::text[] WHERE endpoint = ? AND cuaderno_id = ? AND usuario_id = ?',
      `{${tiposValidos(b.tipos).join(',')}}`, texto(b.endpoint, 1000), c.id, q.id);
    return json({ ok: true });
  });
}

export async function DELETE(req: Request) {
  const b = await cuerpo(req);
  return conCuaderno(async (q, c) => {
    await ejecutar('DELETE FROM push_suscripciones WHERE endpoint = ? AND cuaderno_id = ? AND usuario_id = ?', texto(b.endpoint, 1000), c.id, q.id);
    return json({ ok: true });
  });
}
