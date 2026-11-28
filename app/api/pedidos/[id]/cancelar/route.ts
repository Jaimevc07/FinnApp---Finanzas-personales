import { cuerpo, enNegocio, idDe, type CtxId } from '@/lib/servidor/http';
import { cancelarPedido } from '@/lib/servidor/negocio';

/** { motivo } → { pedido }. Un pedido con pagos no se cancela: primero se deshacen. */
export async function POST(req: Request, ctx: CtxId) {
  return enNegocio(async () => ({ pedido: await cancelarPedido(await idDe(ctx), await cuerpo(req)) }));
}
