import { cuerpo, enNegocio, idDe, type CtxId } from '@/lib/servidor/http';
import { registrarPago } from '@/lib/servidor/negocio';

/** { valor, medio } → { pedido, estado } (el pago cambia el ingreso de ventas del día en Movimientos) */
export async function POST(req: Request, ctx: CtxId) {
  return enNegocio(async () => ({ pedido: await registrarPago(await idDe(ctx), await cuerpo(req)) }), { conEstado: true });
}
