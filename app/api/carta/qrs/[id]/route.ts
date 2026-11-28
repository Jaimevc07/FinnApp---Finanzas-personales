import { borrarQr, leerGestion, renombrarQr } from '@/lib/servidor/carta';
import { cuerpo, enNegocio, idDe, type CtxId } from '@/lib/servidor/http';

export async function PATCH(req: Request, ctx: CtxId) {
  return enNegocio(async () => {
    await renombrarQr(await idDe(ctx), await cuerpo(req));
    return leerGestion();
  });
}

/** Borra un QR: los que estén impresos con ese código dejan de servir. */
export async function DELETE(_req: Request, ctx: CtxId) {
  return enNegocio(async () => {
    await borrarQr(await idDe(ctx));
    return leerGestion();
  });
}
