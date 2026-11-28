import { borrarArchivos, quitarPagina } from '@/lib/servidor/carta';
import { enNegocio, idDe, type CtxId } from '@/lib/servidor/http';

/** Quita una página de la carta (y su archivo) → gestión */
export async function DELETE(_req: Request, ctx: CtxId) {
  let sobran: string[] = [];
  return enNegocio(async () => {
    const r = await quitarPagina(await idDe(ctx));
    sobran = r.sobran;
    return r.gestion;
  }, { despues: () => borrarArchivos(sobran) });
}
