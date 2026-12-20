import { after } from 'next/server';
import { cuerpo, responder } from '@/lib/servidor/http';
import { crear } from '@/lib/servidor/repo';
import { quien } from '@/lib/servidor/sesion';
import { avisarMovimiento } from '@/lib/servidor/avisos';

export async function POST(req: Request) {
  const b = await cuerpo(req);
  return responder(async () => {
    await crear('movimientos', b);
    // Aviso a las demás personas del cuaderno, cuando ya se respondió (no demora el registro)
    const q = quien();
    if (q?.cuaderno) {
      const cuadernoId = q.cuaderno.id;
      after(() => avisarMovimiento(cuadernoId, { id: q.id, nombre: q.nombre }, b)
        .catch(e => console.error('[push] movimiento', e instanceof Error ? e.message : e)));
    }
  });
}
