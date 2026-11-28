import { cuerpo, enNegocio, idDe, type CtxId } from '@/lib/servidor/http';
import { editarPedido } from '@/lib/servidor/negocio';

/** Cambia la mesa, la nota, el descuento o los ítems de un pedido → { pedido } */
export async function PATCH(req: Request, ctx: CtxId) {
  return enNegocio(async () => ({ pedido: await editarPedido(await idDe(ctx), await cuerpo(req)) }));
}
