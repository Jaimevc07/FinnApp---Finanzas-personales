// Cuentas de un pedido del negocio: total, pagado, lo que falta y su estado. Lo usan el servidor y el cliente.
// Este archivo no importa nada en tiempo de ejecución: así lo pueden correr las pruebas con `node --test`.
import type { Pedido, PedidoItem, PedidoPago } from './tipos';

/** Los días del negocio (pedidos, pagos, ventas del día, escaneos) se cuentan en hora de Colombia. */
export const ZONA_NEGOCIO = 'America/Bogota';

/** Día de hoy (AAAA-MM-DD) en hora de Colombia, sin importar dónde corra el código. */
export function hoyNegocio(ahora: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: ZONA_NEGOCIO, year: 'numeric', month: '2-digit', day: '2-digit' }).format(ahora);
}

type ConItems = { items: Pick<PedidoItem, 'precio' | 'cantidad'>[]; descuento: number };
type ConPagos = { pagos: Pick<PedidoPago, 'valor'>[] };

/** Suma de precio × cantidad, antes del descuento. */
export const subtotalPedido = (p: Pick<ConItems, 'items'>): number =>
  p.items.reduce((s, i) => s + Math.round(i.precio) * Math.round(i.cantidad), 0);

/** Subtotal menos el descuento; nunca menos de 0. */
export const totalPedido = (p: ConItems): number => Math.max(0, subtotalPedido(p) - Math.max(0, Math.round(p.descuento || 0)));

export const pagadoPedido = (p: ConPagos): number => p.pagos.reduce((s, g) => s + Math.round(g.valor), 0);

/** Lo que falta por cobrar; nunca menos de 0. */
export const porCobrar = (p: ConItems & ConPagos): number => Math.max(0, totalPedido(p) - pagadoPedido(p));

export type EstadoPedido = 'por-cobrar' | 'pagado' | 'cancelado';

/** El estado se deduce, no se guarda: cancelado, por cobrar (falta plata) o pagado (no falta). */
export function estadoPedido(p: ConItems & ConPagos & { cancelado: boolean }): EstadoPedido {
  if (p.cancelado) return 'cancelado';
  return porCobrar(p) > 0 ? 'por-cobrar' : 'pagado';
}

/** Cuántas unidades lleva el pedido (2 perros + 1 gaseosa = 3). */
export const unidadesPedido = (p: Pick<ConItems, 'items'>): number => p.items.reduce((s, i) => s + Math.round(i.cantidad), 0);

/** "2 Perro sencillo, 1 Gaseosa" (corta la lista si es larga). */
export function resumenItems(items: Pick<PedidoItem, 'nombre' | 'cantidad'>[], max = 3): string {
  const partes = items.slice(0, max).map(i => `${i.cantidad} ${i.nombre}`);
  const resto = items.length - partes.length;
  return partes.join(', ') + (resto > 0 ? ` y ${resto} más` : '');
}

/** "#12 · Mesa 3" o "#12" */
export const tituloPedido = (p: Pick<Pedido, 'numero' | 'etiqueta'>): string => `#${p.numero}${p.etiqueta ? ` · ${p.etiqueta}` : ''}`;

/** Ventas del día por medio de pago: la suma de los pagos de esa fecha, agrupada por medio. */
export function ventasPorMedio(pagos: Pick<PedidoPago, 'valor' | 'medio' | 'fecha'>[], fecha: string): Record<string, number> {
  const r: Record<string, number> = {};
  for (const g of pagos) if (g.fecha === fecha) r[g.medio] = (r[g.medio] ?? 0) + Math.round(g.valor);
  return r;
}

/** Devuelta al pagar en efectivo: lo recibido menos lo cobrado (0 si no alcanza o no se escribió). */
export const cambio = (recibido: number, cobrado: number): number => Math.max(0, Math.round(recibido || 0) - Math.round(cobrado || 0));
