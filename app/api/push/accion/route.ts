// Botones de la notificación ("Ya lo pagué", "Ya llegó", "Aportar"): registran el movimiento sin abrir la app.
// Llega desde el service worker con la sesión del navegador; el cuaderno viene en el aviso y se valida aquí.
import { cuerpo, json, respuestaDeError } from '@/lib/servidor/http';
import { enCuaderno, una } from '@/lib/servidor/db';
import { crear } from '@/lib/servidor/repo';
import { comoMiembro, miembroActual, type CuadernoActual } from '@/lib/servidor/sesion';
import { hoyNegocio } from '@/lib/pedidos';

export async function POST(req: Request) {
  try {
    const b = await cuerpo(req);
    const q = await miembroActual();
    const id = Number(b.cuaderno);
    const c = await una<CuadernoActual>(`SELECT c.id, c.nombre, c.icono, cm.permiso, c.tipo FROM cuaderno_miembros cm
      JOIN cuadernos c ON c.id = cm.cuaderno_id WHERE cm.cuaderno_id = ? AND cm.usuario_id = ? AND cm.activo`, Number.isInteger(id) ? id : 0, q.id);
    if (!c) throw new Error('No tienes acceso a este cuaderno');
    if (c.permiso === 'lector') throw new Error('Solo puedes ver este cuaderno');
    const r = (b.registro ?? {}) as Record<string, unknown>;
    const rubro = Number(r.rubro_id);
    const valor = Number(r.valor);
    if (!(rubro > 0) || !(valor > 0) || !/^\d{4}-\d{2}$/.test(String(r.mes))) throw new Error('Aviso sin datos para registrar');
    const tipo = r.tipo === 'ingreso' ? 'ingreso' : 'egreso';
    const registrado = await comoMiembro({ ...q, cuaderno: c }, () => enCuaderno(c.id, async () => {
      // Dos toques (o el botón en dos celulares) no lo registran dos veces
      const ya = await una(`SELECT 1 FROM movimientos WHERE rubro_id = ? AND mes = ? AND tipo = ? AND valor = ? AND creado > now() - interval '2 days'`, rubro, String(r.mes), tipo, valor);
      if (ya) return false;
      await crear('movimientos', {
        tipo, valor, rubro_id: rubro, mes: String(r.mes), fecha: hoyNegocio(),
        descripcion: String(r.descripcion ?? '').slice(0, 160) || 'Pago', categoria: String(r.categoria ?? '').slice(0, 80),
        medio: 'Débito / transferencia',
      });
      return true;
    }));
    return json({ ok: true, registrado });
  } catch (e) {
    return respuestaDeError(e);
  }
}
