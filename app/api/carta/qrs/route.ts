import { crearQr, leerGestion } from '@/lib/servidor/carta';
import { cuerpo, enNegocio } from '@/lib/servidor/http';

/** { nombre } → gestión. Cada QR lleva un código corto propio para contar sus escaneos. */
export async function POST(req: Request) {
  return enNegocio(async c => {
    await crearQr(c, await cuerpo(req));
    return leerGestion();
  });
}
