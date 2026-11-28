// Pruebas de las cuentas de un pedido. Se corren con `npm test` (node --test, sin dependencias).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  cambio, estadoPedido, hoyNegocio, pagadoPedido, porCobrar, resumenItems, subtotalPedido, tituloPedido, totalPedido,
  unidadesPedido, ventasPorMedio,
} from './pedidos.ts';

const pedido = (extra = {}) => ({
  items: [{ nombre: 'Perro', precio: 8000, cantidad: 2 }, { nombre: 'Gaseosa', precio: 3500, cantidad: 1 }],
  descuento: 0, pagos: [], cancelado: false, ...extra,
});

test('el total suma precio × cantidad y resta el descuento', () => {
  assert.equal(subtotalPedido(pedido()), 19500);
  assert.equal(totalPedido(pedido()), 19500);
  assert.equal(totalPedido(pedido({ descuento: 1500 })), 18000);
});

test('el total nunca queda por debajo de cero', () => {
  assert.equal(totalPedido(pedido({ descuento: 50000 })), 0);
  assert.equal(totalPedido({ items: [], descuento: 0 }), 0);
});

test('lo pagado es la suma de los abonos y lo que falta nunca es negativo', () => {
  const p = pedido({ pagos: [{ valor: 10000 }, { valor: 5000 }] });
  assert.equal(pagadoPedido(p), 15000);
  assert.equal(porCobrar(p), 4500);
  assert.equal(porCobrar(pedido({ pagos: [{ valor: 30000 }] })), 0);
});

test('el estado se deduce: por cobrar, pagado o cancelado', () => {
  assert.equal(estadoPedido(pedido()), 'por-cobrar');
  assert.equal(estadoPedido(pedido({ pagos: [{ valor: 10000 }] })), 'por-cobrar');
  assert.equal(estadoPedido(pedido({ pagos: [{ valor: 19500 }] })), 'pagado');
  assert.equal(estadoPedido(pedido({ cancelado: true })), 'cancelado');
  // Un descuento que cubre todo deja el pedido pagado sin abonos
  assert.equal(estadoPedido(pedido({ descuento: 19500 })), 'pagado');
});

test('unidades, resumen y título', () => {
  assert.equal(unidadesPedido(pedido()), 3);
  assert.equal(resumenItems(pedido().items), '2 Perro, 1 Gaseosa');
  assert.equal(resumenItems([...pedido().items, { nombre: 'Papas', cantidad: 1 }, { nombre: 'Jugo', cantidad: 2 }]), '2 Perro, 1 Gaseosa, 1 Papas y 1 más');
  assert.equal(tituloPedido({ numero: 12, etiqueta: 'Mesa 3' }), '#12 · Mesa 3');
  assert.equal(tituloPedido({ numero: 12, etiqueta: '' }), '#12');
});

test('las ventas del día se agrupan por medio de pago y solo cuentan esa fecha', () => {
  const pagos = [
    { valor: 10000, medio: 'Efectivo', fecha: '2026-11-28' },
    { valor: 5000, medio: 'Efectivo', fecha: '2026-11-28' },
    { valor: 8000, medio: 'Débito / transferencia', fecha: '2026-11-28' },
    { valor: 99000, medio: 'Efectivo', fecha: '2026-11-27' },
  ];
  assert.deepEqual(ventasPorMedio(pagos, '2026-11-28'), { Efectivo: 15000, 'Débito / transferencia': 8000 });
  assert.deepEqual(ventasPorMedio(pagos, '2026-11-26'), {});
});

test('el cambio en efectivo no es negativo', () => {
  assert.equal(cambio(50000, 19500), 30500);
  assert.equal(cambio(10000, 19500), 0);
  assert.equal(cambio(0, 19500), 0);
});

test('el día del negocio se cuenta en hora de Colombia', () => {
  // 03:00 UTC del 29 = 22:00 del 28 en Colombia
  assert.equal(hoyNegocio(new Date('2026-11-29T03:00:00Z')), '2026-11-28');
  assert.equal(hoyNegocio(new Date('2026-11-29T05:00:00Z')), '2026-11-29');
});
