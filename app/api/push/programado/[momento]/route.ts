// Envío programado de avisos (Vercel Schedules, vercel.json): 7:00 a. m. y 8:00 p. m. hora Colombia.
// La ruta es pública para el programador, así que exige CRON_SECRET en cada llamada.
import { corridaProgramada } from '@/lib/servidor/avisos';

export const maxDuration = 300;

export async function GET(req: Request, ctx: { params: Promise<{ momento: string }> }) {
  const secreto = process.env.CRON_SECRET;
  if (!secreto || req.headers.get('authorization') !== `Bearer ${secreto}`) return new Response('No autorizado', { status: 401 });
  const { momento: m } = await ctx.params;
  if (m !== 'manana' && m !== 'noche') return new Response('No existe', { status: 404 });
  const momento = m;
  try {
    return Response.json(await corridaProgramada(momento));
  } catch (e) {
    console.error('[push] corrida', e instanceof Error ? e.message : e);
    return Response.json({ error: 'No se pudo completar la corrida' }, { status: 500 });
  }
}
