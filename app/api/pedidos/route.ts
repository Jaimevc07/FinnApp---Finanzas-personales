// Pedidos del negocio. No viajan en el estado del cuaderno (crecen sin límite): se piden aparte.
import { cuerpo, enNegocio } from '@/lib/servidor/http';
import { crearPedido, listarPedidos } from '@/lib/servidor/negocio';

export const dynamic = 'force-dynamic';

/** Sin parámetros: los de hoy más los que están por cobrar. ?dia=AAAA-MM-DD: los de ese día. */
export function GET(req: Request) {
  return enNegocio(() => listarPedidos(new URL(req.url).searchParams.get('dia')), { permiso: 'lector' });
}

/** { etiqueta?, telefono?, nota?, descuento?, items: [{ producto_id | (nombre, precio), cantidad, nota? }] } → { pedido } */
export async function POST(req: Request) {
  return enNegocio(async () => ({ pedido: await crearPedido(await cuerpo(req)) }));
}
