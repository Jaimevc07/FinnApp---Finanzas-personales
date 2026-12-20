// Manda un aviso de prueba a este dispositivo.
import { cuerpo, conCuaderno, json } from '@/lib/servidor/http';
import { avisoDePrueba } from '@/lib/servidor/avisos';

export async function POST(req: Request) {
  const b = await cuerpo(req);
  return conCuaderno(async (q, c) => {
    await avisoDePrueba(q.id, String(b.endpoint ?? ''), c.id);
    return json({ ok: true });
  });
}
