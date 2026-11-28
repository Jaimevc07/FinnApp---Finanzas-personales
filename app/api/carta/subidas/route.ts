import { prepararSubidas } from '@/lib/servidor/carta';
import { cuerpo, enNegocio } from '@/lib/servidor/http';

/** { cantidad } → { subidas: [{ ruta, token }] }: direcciones firmadas para subir las imágenes directo al almacenamiento. */
export async function POST(req: Request) {
  return enNegocio(async c => prepararSubidas(c, (await cuerpo(req)).cantidad));
}
