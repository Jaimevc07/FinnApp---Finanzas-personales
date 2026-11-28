import { cuerpo, responder } from '@/lib/servidor/http';
import { crearProducto } from '@/lib/servidor/negocio';

/** { nombre, precio, grupo?, icono?, activo? } → estado del cuaderno */
export async function POST(req: Request) {
  return responder(async () => crearProducto(await cuerpo(req)));
}
