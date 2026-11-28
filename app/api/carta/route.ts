// Gestión de la carta por QR del negocio (con sesión). La carta pública está en /carta/[slug].
import { editarCarta, leerGestion } from '@/lib/servidor/carta';
import { cuerpo, enNegocio } from '@/lib/servidor/http';

export const dynamic = 'force-dynamic';

/** { carta, paginas, qrs } */
export function GET() {
  return enNegocio(() => leerGestion(), { permiso: 'lector' });
}

/** { slug?, titulo?, publicada? } → gestión */
export async function PATCH(req: Request) {
  return enNegocio(async c => {
    await editarCarta(c, await cuerpo(req));
    return leerGestion();
  });
}
