import { cuerpo, idDe, responder, type CtxId } from '@/lib/servidor/http';
import { actualizarProducto, quitarProducto } from '@/lib/servidor/negocio';

/** Cambia nombre, precio, grupo, ícono, si está disponible o si está archivado. */
export async function PATCH(req: Request, ctx: CtxId) {
  return responder(async () => actualizarProducto(await idDe(ctx), await cuerpo(req)));
}

/** Si el producto ya se vendió, se archiva; si no, se borra. */
export async function DELETE(_req: Request, ctx: CtxId) {
  return responder(async () => quitarProducto(await idDe(ctx)));
}
