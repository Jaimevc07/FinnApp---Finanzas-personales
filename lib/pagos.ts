// Fechas de pago del mes: los ítems con "día de pago" (gastos fijos, cuotas y tarjetas) y los ingresos con
// "día en que se recibe". Alimenta el recordatorio de Inicio y el calendario de pagos.
// Lo que se silencia o se cierra se guarda en este dispositivo (cada persona decide qué le recuerdan).
import { recibidoPorRubro, valorCelda } from './calculos';
import type { Estado, Rubro } from './tipos';

export type PagoDelMes = {
  rubro: Rubro;
  categoria: string;
  ingreso: boolean;
  /** Día del mes ya ajustado (el 31 en un mes de 30 días es el 30) */
  dia: number;
  /** AAAA-MM-DD */
  fecha: string;
  /** Lo del presupuesto en ese mes */
  valor: number;
  /** Ya se registró completo («Pagado» / «Recibido») */
  pagado: boolean;
  /** Días que faltan desde hoy (negativo = ya pasó). Nulo si el mes no es el actual. */
  faltan: number | null;
  /** La persona lo silenció en este dispositivo */
  silenciado: boolean;
};

const CLAVE_SILENCIADOS = 'fh-pagos-silenciados';
const CLAVE_CERRADO = 'fh-pagos-cerrado';

export function silenciados(): number[] {
  try { return JSON.parse(localStorage.getItem(CLAVE_SILENCIADOS) ?? '[]'); } catch { return []; }
}
export function silenciar(id: number, si: boolean) {
  try {
    const s = new Set(silenciados());
    if (si) s.add(id); else s.delete(id);
    localStorage.setItem(CLAVE_SILENCIADOS, JSON.stringify([...s]));
    window.dispatchEvent(new Event('fh-pagos'));
  } catch { /* sin almacenamiento */ }
}

/** El aviso cerrado se recuerda por su contenido: si cambia (otro pago se acerca o vence), vuelve a salir. */
export const avisoCerrado = (firma: string) => { try { return localStorage.getItem(CLAVE_CERRADO) === firma; } catch { return false; } };
export function cerrarAviso(firma: string) {
  try { localStorage.setItem(CLAVE_CERRADO, firma); window.dispatchEvent(new Event('fh-pagos')); } catch { /* */ }
}

/** Los pagos (y cobros) con día del mes `mes` (AAAA-MM), ordenados por día. */
export function pagosDelMes(e: Estado, mes: string, hoy: string, mudos: number[] = []): PagoDelMes[] {
  const [a, m] = mes.split('-').map(Number);
  const ultimoDia = new Date(a, m, 0).getDate();
  const delMes = e.periodos.some(p => p.id === mes);
  const recibido = delMes ? recibidoPorRubro(e, mes) : new Map();
  const hoyDia = hoy.startsWith(mes) ? Number(hoy.slice(8, 10)) : null;
  const lista: PagoDelMes[] = [];
  for (const r of e.rubros) {
    if (!r.dia_pago) continue;
    const valor = delMes ? valorCelda(e, r, mes) : 0;
    if (valor <= 0) continue;
    const cat = e.categorias.find(c => c.id === r.categoria_id);
    if (!cat) continue;
    const dia = Math.min(r.dia_pago, ultimoDia);
    const x = recibido.get(r.id);
    lista.push({
      rubro: r, categoria: cat.nombre, ingreso: cat.seccion === 'ingreso', dia,
      fecha: `${mes}-${String(dia).padStart(2, '0')}`,
      valor, pagado: !!x && x.plan > 0 && x.pendiente === 0,
      faltan: hoyDia === null ? null : dia - hoyDia,
      silenciado: mudos.includes(r.id),
    });
  }
  return lista.sort((x, y) => x.dia - y.dia || Number(x.ingreso) - Number(y.ingreso));
}

/** Lo que hay que recordar hoy: pagos sin hacer que vencen en 5 días o menos, o que ya vencieron este mes. */
export const porRecordar = (pagos: PagoDelMes[]) =>
  pagos.filter(p => !p.ingreso && !p.pagado && !p.silenciado && p.faltan !== null && p.faltan <= 5);

/** "Vence hoy", "Vence en 2 días", "Venció hace 3 días", "Pagado". */
export function estadoPago(p: PagoDelMes): { texto: string; tono: 'pos' | 'neg' | 'warn' | 'muted' } {
  const verbo = p.ingreso ? 'Llega' : 'Vence';
  if (p.pagado) return { texto: p.ingreso ? 'Recibido' : 'Pagado', tono: 'pos' };
  if (p.faltan === null) return { texto: `${verbo} el día ${p.dia}`, tono: 'muted' };
  if (p.faltan < 0) return { texto: p.ingreso ? `No ha llegado · era el día ${p.dia}` : `Venció hace ${-p.faltan} ${p.faltan === -1 ? 'día' : 'días'}`, tono: 'neg' };
  if (p.faltan === 0) return { texto: `${verbo} hoy`, tono: 'warn' };
  if (p.faltan <= 5) return { texto: `${verbo} en ${p.faltan} ${p.faltan === 1 ? 'día' : 'días'}`, tono: 'warn' };
  return { texto: `${verbo} el día ${p.dia}`, tono: 'muted' };
}
