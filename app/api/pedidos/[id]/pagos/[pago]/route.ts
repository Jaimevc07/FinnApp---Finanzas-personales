import { enNegocio } from '@/lib/servidor/http';
import { deshacerPago } from '@/lib/servidor/negocio';

/** Deshace un pago → { pedido, estado } */
export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string; pago: string }> }) {
  return enNegocio(async () => {
    const { id, pago } = await ctx.params;
    if (!Number.isInteger(Number(id)) || !Number.isInteger(Number(pago))) throw new Error('Id no válido');
    return { pedido: await deshacerPago(Number(id), Number(pago)) };
  }, { conEstado: true });
}
