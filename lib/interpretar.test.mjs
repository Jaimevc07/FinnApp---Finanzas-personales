// Pruebas del registro en lenguaje natural. Se corren con `npm test` (node --test, sin dependencias).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { COMERCIOS, comercioDeMovimiento, detectarComercio } from './comercios.ts';
import { extraerMonto, interpretar, palabrasANumeros } from './interpretar.ts';

// Un cuaderno de ejemplo. Hoy: jueves 18 de diciembre de 2026.
const ctx = (extra = {}) => ({
  hoy: '2026-12-18',
  comercios: COMERCIOS,
  trm: 4000,
  categorias: [
    { nombre: 'Ingresos fijos', ingreso: true },
    { nombre: 'Ingresos Extra', ingreso: true },
    { nombre: 'Gastos del hogar', ingreso: false },
    { nombre: 'Suscripciones', ingreso: false },
    { nombre: 'Transporte y Salud', ingreso: false },
    { nombre: 'Vivienda', ingreso: false },
  ],
  rubros: [
    { id: 1, nombre: 'Sueldo Jaime', categoria: 'Ingresos fijos', ingreso: true },
    { id: 2, nombre: 'Prima', categoria: 'Ingresos Extra', ingreso: true },
    { id: 10, nombre: 'Mercado', categoria: 'Gastos del hogar', ingreso: false },
    { id: 11, nombre: 'Aseo', categoria: 'Gastos del hogar', ingreso: false },
    { id: 20, nombre: 'Spotify', categoria: 'Suscripciones', ingreso: false },
    { id: 21, nombre: 'Netflix', categoria: 'Suscripciones', ingreso: false },
    { id: 22, nombre: 'Claude', categoria: 'Suscripciones', ingreso: false },
    { id: 30, nombre: 'Combustible', categoria: 'Transporte y Salud', ingreso: false },
    { id: 31, nombre: 'Droguería', categoria: 'Transporte y Salud', ingreso: false },
    { id: 40, nombre: 'Arriendo', categoria: 'Vivienda', ingreso: false },
  ],
  tarjetas: [{ id: 50, nombre: 'TC Visa Bancolombia' }, { id: 51, nombre: 'Tarjeta Falabella' }],
  historial: [],
  valorRubro: id => ({ 1: 5_800_000, 20: 16_900, 40: 1_500_000 })[id] ?? 0,
  ...extra,
});

/* ---------- Los ejemplos que se pidieron ---------- */

test('"compre 54345 en el ara para hogar"', () => {
  const r = interpretar('compre 54345 en el ara para hogar', ctx());
  assert.equal(r.tipo, 'egreso');
  assert.equal(r.valor, 54345);
  assert.equal(r.comercio?.id, 'ara');
  assert.equal(r.categoria, 'Gastos del hogar');
  assert.equal(r.rubroId, 10); // Mercado, por ser un supermercado
  assert.equal(r.descripcion, 'Compra en Ara');
  assert.equal(r.fecha, '2026-12-18');
  assert.deepEqual(r.faltantes, []);
});

test('"me pagaron mi sueldo" toma el valor del presupuesto', () => {
  const r = interpretar('me pagaron mi sueldo', ctx());
  assert.equal(r.tipo, 'ingreso');
  assert.equal(r.rubroId, 1);
  assert.equal(r.categoria, 'Ingresos fijos');
  assert.equal(r.valor, 5_800_000);
  assert.equal(r.valorDelPlan, true);
  assert.equal(r.descripcion, 'Sueldo Jaime');
});

test('"pagué mi suscripción de Spotify"', () => {
  const r = interpretar('pagué mi suscripción de Spotify', ctx());
  assert.equal(r.tipo, 'egreso');
  assert.equal(r.comercio?.id, 'spotify');
  assert.equal(r.rubroId, 20);
  assert.equal(r.categoria, 'Suscripciones');
  assert.equal(r.valor, 16_900);
  assert.equal(r.descripcion, 'Suscripción Spotify');
});

/* ---------- Montos ---------- */

test('montos escritos de muchas formas', () => {
  const m = t => extraerMonto(palabrasANumeros(t))?.valor;
  assert.equal(m('compre 54.345'), 54345);
  assert.equal(m('compre $54.345'), 54345);
  assert.equal(m('gaste 54,345'), 54345);
  assert.equal(m('pague 54 mil'), 54000);
  assert.equal(m('pague 54k'), 54000);
  assert.equal(m('me pagaron 1,2 millones'), 1_200_000);
  assert.equal(m('me pagaron 1.5m'), 1_500_000);
  assert.equal(m('2 palos'), 2_000_000);
  assert.equal(m('1.500.000'), 1_500_000);
  assert.equal(m('20 lucas'), 20_000);
});

test('montos dictados en palabras', () => {
  assert.equal(palabrasANumeros('cincuenta y cuatro mil trescientos cuarenta y cinco'), '54345');
  assert.equal(palabrasANumeros('dos millones trescientos mil'), '2300000');
  assert.equal(palabrasANumeros('medio millon'), '500000');
  assert.equal(palabrasANumeros('un millon'), '1000000');
  assert.equal(palabrasANumeros('compre un mercado'), 'compre un mercado');
  assert.equal(interpretar('compré cincuenta mil en el éxito', ctx()).valor, 50000);
});

test('en dólares se convierte con la TRM', () => {
  const r = interpretar('pagué claude 20 dólares', ctx());
  assert.equal(r.valorUsd, 20);
  assert.equal(r.valor, 80000);
  assert.equal(r.comercio?.id, 'claude');
  assert.equal(r.rubroId, 22);
  const usd = interpretar('chatgpt usd 20', ctx());
  assert.equal(usd.valor, 80000);
});

test('números que no son montos: días, cantidades pequeñas y nombres de comercios', () => {
  assert.equal(interpretar('compré en el D1 35.000', ctx()).valor, 35000);
  assert.equal(interpretar('pagué office 365 por 40 mil', ctx()).valor, 40000);
  assert.equal(interpretar('compré 2 libras de carne por 30 mil', ctx()).valor, 30000);
  const r = interpretar('pagué el arriendo el 5', ctx());
  assert.equal(r.valor, 1_500_000); // del presupuesto: el 5 es el día
  assert.equal(r.fecha, '2026-12-05');
});

test('sin monto y sin presupuesto queda como faltante', () => {
  const r = interpretar('compré en el éxito', ctx());
  assert.equal(r.valor, 0);
  assert.deepEqual(r.faltantes, ['valor']);
});

/* ---------- Tipo ---------- */

test('ingresos y egresos por el verbo', () => {
  assert.equal(interpretar('recibí 300 mil de un trabajo', ctx()).tipo, 'ingreso');
  assert.equal(interpretar('me consignaron 100 mil', ctx()).tipo, 'ingreso');
  assert.equal(interpretar('me devolvieron 20 mil de falabella', ctx()).tipo, 'ingreso');
  assert.equal(interpretar('me cobraron 12 mil de cuota de manejo', ctx()).tipo, 'egreso');
  assert.equal(interpretar('gasté 15 mil en almuerzo', ctx()).tipo, 'egreso');
  assert.equal(interpretar('netflix 44.900', ctx()).tipo, 'egreso');
  assert.equal(interpretar('netflix 44.900', ctx()).tipoExplicito, false);
});

test('sin verbo, manda el botón con que se abrió el registro', () => {
  assert.equal(interpretar('300 mil de un trabajo', ctx({ tipoPorDefecto: 'ingreso' })).tipo, 'ingreso');
  assert.equal(interpretar('compré 10 mil', ctx({ tipoPorDefecto: 'ingreso' })).tipo, 'egreso');
});

test('la devolución de un comercio es un ingreso con su descripción', () => {
  const r = interpretar('me devolvieron 20 mil de falabella', ctx());
  assert.equal(r.descripcion, 'Devolución de Falabella');
});

/* ---------- Comercios ---------- */

test('reconoce comercios sin tildes ni mayúsculas, y no dentro de otras palabras', () => {
  assert.equal(detectarComercio('Compra en Olímpica')?.id, 'olimpica');
  assert.equal(detectarComercio('mercado para la casa'), null); // "ara" no está en "para"
  assert.equal(detectarComercio('pedí en rappi')?.id, 'rappi');
  assert.equal(detectarComercio('uber eats')?.id, 'uber-eats');
  assert.equal(detectarComercio('uber al trabajo')?.id, 'uber');
  assert.equal(detectarComercio('youtube music')?.id, 'youtube-music');
  assert.equal(detectarComercio('icloud 200 gb')?.id, 'icloud');
  assert.equal(detectarComercio('tanqueé en terpel')?.id, 'terpel');
  assert.equal(detectarComercio('claro, pagué el agua'), null); // "claro" como muletilla
  assert.equal(detectarComercio('pagué el plan de claro')?.id, 'claro');
});

test('el comercio de un movimiento viejo sale de su descripción', () => {
  assert.equal(comercioDeMovimiento({ comercio: null, descripcion: 'Netflix diciembre' })?.id, 'netflix');
  assert.equal(comercioDeMovimiento({ comercio: 'ara', descripcion: 'lo que sea' })?.id, 'ara');
  assert.equal(comercioDeMovimiento({ comercio: null, descripcion: 'Arriendo' }), null);
});

test('descripción según el tipo de comercio', () => {
  assert.equal(interpretar('tanqueé 80 mil en terpel', ctx()).descripcion, 'Tanqueo en Terpel');
  assert.equal(interpretar('pedí en rappi 45 mil', ctx()).descripcion, 'Pedido en Rappi');
  assert.equal(interpretar('uber 18 mil', ctx()).descripcion, 'Viaje en Uber');
  assert.equal(interpretar('pagué claro 65 mil', ctx()).descripcion, 'Pago Claro');
});

/* ---------- Categoría e ítem ---------- */

test('el ítem dicho en la frase gana', () => {
  const r = interpretar('pagué el arriendo 1.500.000', ctx());
  assert.equal(r.rubroId, 40);
  assert.equal(r.categoria, 'Vivienda');
  assert.equal(r.descripcion, 'Arriendo');
});

test('una droguería va a su ítem por las pistas del grupo', () => {
  const r = interpretar('compré 32 mil en cruz verde', ctx());
  assert.equal(r.rubroId, 31);
});

test('una suscripción de IA sin ítem propio no cae en "Droguería" por la sílaba "ía"', () => {
  const sinClaude = ctx().rubros.filter(r => r.id !== 22);
  const r = interpretar('pagué perplexity 20 dólares', ctx({ rubros: sinClaude }));
  assert.equal(r.categoria, 'Suscripciones');
  assert.notEqual(r.rubroId, 31);
});

test('el combustible va a su ítem', () => {
  assert.equal(interpretar('tanqueé 80 mil en terpel', ctx()).rubroId, 30);
});

test('aprende de la última vez con ese comercio', () => {
  const historial = [{ comercio: 'exito', tipo: 'egreso', categoria: 'Gastos del hogar', rubro_id: 11, medio: 'Tarjeta de crédito', tarjeta_id: 51 }];
  const r = interpretar('compré 120 mil en el éxito', ctx({ historial }));
  assert.equal(r.rubroId, 11);
  assert.equal(r.medio, 'Tarjeta de crédito');
  assert.equal(r.tarjetaId, 51);
});

test('sin pistas, la categoría queda como faltante y la descripción es la frase limpia', () => {
  const r = interpretar('compré unas empanadas 12 mil', ctx());
  assert.equal(r.categoria, null);
  assert.ok(r.faltantes.includes('categoria'));
  assert.equal(r.descripcion, 'Empanadas');
});

/* ---------- Fecha y medio ---------- */

test('fechas habladas', () => {
  assert.equal(interpretar('ayer compré 10 mil', ctx()).fecha, '2026-12-17');
  assert.equal(interpretar('anoche pedí 30 mil', ctx()).fecha, '2026-12-17');
  assert.equal(interpretar('antier pagué 10 mil', ctx()).fecha, '2026-12-16');
  assert.equal(interpretar('el lunes pagué 10 mil', ctx()).fecha, '2026-12-14');
  assert.equal(interpretar('el 20 compré 10 mil', ctx()).fecha, '2026-11-20'); // el 20 aún no llega: noviembre
  assert.equal(interpretar('el 3 de diciembre pagué 10 mil', ctx()).fecha, '2026-12-03');
  assert.equal(interpretar('compré 10 mil', ctx()).fechaExplicita, false);
});

test('medio de pago y tarjeta por su nombre', () => {
  assert.equal(interpretar('compré 10 mil en efectivo', ctx()).medio, 'Efectivo');
  assert.equal(interpretar('pagué 10 mil por nequi', ctx()).medio, 'Débito / transferencia');
  const visa = interpretar('compré 10 mil con la visa', ctx());
  assert.equal(visa.medio, 'Tarjeta de crédito');
  assert.equal(visa.tarjetaId, 50);
  const fala = interpretar('compré 10 mil con la tarjeta falabella', ctx());
  assert.equal(fala.tarjetaId, 51);
  assert.equal(interpretar('compré 10 mil', ctx()).medio, null);
});

/* ---------- Marcas para colorear la frase ---------- */

test('colorea monto, comercio, categoría, medio y fecha sin solaparse', async () => {
  const { marcasFrase } = await import('./interpretar.ts');
  const f = 'Ayer compré 54 mil en el Ara para el hogar con la tarjeta';
  const c = ctx();
  const r = interpretar(f, c);
  const m = marcasFrase(f, c, r);
  const txt = tipo => m.filter(x => x.tipo === tipo).map(x => f.slice(x.inicio, x.fin));
  assert.deepEqual(txt('fecha'), ['Ayer']);
  assert.deepEqual(txt('monto'), ['54 mil']);
  assert.deepEqual(txt('comercio'), ['Ara']);
  assert.deepEqual(txt('categoria'), ['hogar']);
  assert.deepEqual(txt('medio'), ['con la tarjeta']);
  for (let i = 1; i < m.length; i++) assert.ok(m[i].inicio >= m[i - 1].fin);
});

test('no colorea artículos ni días como montos', async () => {
  const { marcasFrase } = await import('./interpretar.ts');
  const f = 'pagué el arriendo el 5 un millón';
  const c = ctx();
  const m = marcasFrase(f, c, interpretar(f, c));
  const txt = tipo => m.filter(x => x.tipo === tipo).map(x => f.slice(x.inicio, x.fin));
  assert.deepEqual(txt('fecha'), ['el 5']);
  assert.deepEqual(txt('monto'), ['un millón']);
  assert.deepEqual(txt('categoria'), ['arriendo']);
});
