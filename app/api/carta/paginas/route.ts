import { borrarArchivos, leerGestion, ordenarPaginas, registrarPaginas } from '@/lib/servidor/carta';
import { cuerpo, enNegocio } from '@/lib/servidor/http';

/** { reemplazar?, paginas: [{ ruta, ancho, alto }] } → gestión. Registra las imágenes ya subidas. */
export async function POST(req: Request) {
  let sobran: string[] = [];
  return enNegocio(async c => {
    const r = await registrarPaginas(c, await cuerpo(req));
    sobran = r.sobran;
    return r.gestion;
  }, { despues: () => borrarArchivos(sobran) });
}

/** { orden: [id, id, …] } → gestión */
export async function PATCH(req: Request) {
  return enNegocio(async () => {
    await ordenarPaginas(await cuerpo(req));
    return leerGestion();
  });
}
