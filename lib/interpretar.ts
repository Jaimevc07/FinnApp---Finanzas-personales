// Entiende una frase como se habla y la vuelve un movimiento: "compré 54345 en el Ara para hogar",
// "me pagaron mi sueldo", "pagué mi suscripción de Spotify". Sin IA: reglas, el catálogo de comercios
// y lo que el cuaderno ya tiene (categorías, ítems, tarjetas y movimientos anteriores).
// Solo importa archivos sin dependencias: así lo pueden correr las pruebas con `node --test`.
import { PISTAS_GRUPO, normalizar, patronComercio, type Comercio } from './comercios.ts';

export type TipoInterpretado = 'ingreso' | 'egreso';

export const MEDIO_DEBITO = 'Débito / transferencia';
export const MEDIO_EFECTIVO = 'Efectivo';
export const MEDIO_TARJETA = 'Tarjeta de crédito';

/** Lo que el intérprete necesita saber del cuaderno (datos simples, sin depender de Estado). */
export type ContextoInterpretar = {
  /** AAAA-MM-DD */
  hoy: string;
  comercios: Comercio[];
  /** Pesos por dólar */
  trm: number;
  categorias: { nombre: string; ingreso: boolean }[];
  /** Ítems del presupuesto con el nombre de su categoría */
  rubros: { id: number; nombre: string; categoria: string; ingreso: boolean }[];
  tarjetas: { id: number; nombre: string }[];
  /** Movimientos anteriores, del más reciente al más viejo */
  historial: { comercio: string | null; tipo: TipoInterpretado; categoria: string; rubro_id: number | null; medio: string; tarjeta_id: number | null }[];
  /** Si la frase no dice si entra o sale (p. ej. se abrió el registro con el botón "Ingreso") */
  tipoPorDefecto?: TipoInterpretado;
  /** Lo que falta por pagar o recibir de un ítem en el mes (para "me pagaron el sueldo" sin monto) */
  valorRubro?: (id: number, tipo: TipoInterpretado) => number;
};

export type Interpretacion = {
  tipo: TipoInterpretado;
  /** El tipo lo dijo la frase (si no, se supone egreso) */
  tipoExplicito: boolean;
  /** En pesos (0 si no se encontró) */
  valor: number;
  /** Si se dijo en dólares */
  valorUsd: number | null;
  /** El valor salió del presupuesto (la frase no traía monto) */
  valorDelPlan: boolean;
  comercio: Comercio | null;
  categoria: string | null;
  rubroId: number | null;
  /** AAAA-MM-DD */
  fecha: string;
  fechaExplicita: boolean;
  medio: string | null;
  tarjetaId: number | null;
  descripcion: string;
  /** Lo que no se pudo entender */
  faltantes: ('valor' | 'categoria')[];
};

/* ---------------- Números ---------------- */

const NUMEROS: Record<string, number> = {
  cero: 0, un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10,
  once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19,
  veinte: 20, veintiun: 21, veintiuno: 21, veintiuna: 21, veintidos: 22, veintitres: 23, veinticuatro: 24, veinticinco: 25,
  veintiseis: 26, veintisiete: 27, veintiocho: 28, veintinueve: 29, treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60,
  setenta: 70, ochenta: 80, noventa: 90, cien: 100, ciento: 100, doscientos: 200, doscientas: 200, trescientos: 300,
  trescientas: 300, cuatrocientos: 400, cuatrocientas: 400, quinientos: 500, quinientas: 500, seiscientos: 600,
  seiscientas: 600, setecientos: 700, setecientas: 700, ochocientos: 800, ochocientas: 800, novecientos: 900, novecientas: 900,
};
const ARTICULOS = new Set(['un', 'una', 'uno']);

/** "cincuenta y cuatro mil trescientos" → "54300"; "medio millón" → "500000"; "un mercado" queda igual. */
export function palabrasANumeros(texto: string): string {
  const t = texto.split(/\s+/);
  const out: string[] = [];
  let i = 0;
  while (i < t.length) {
    const w = t[i];
    const empieza = w in NUMEROS || (w === 'medio' && /^millon(es)?$/.test(t[i + 1] ?? ''));
    if (!empieza) { out.push(w); i++; continue; }
    let total = 0, actual = 0, j = i, palabras: string[] = [];
    let medio = false;
    while (j < t.length) {
      const x = t[j];
      if (x in NUMEROS) actual += NUMEROS[x];
      else if (x === 'medio' && /^millon(es)?$/.test(t[j + 1] ?? '')) medio = true;
      else if (x === 'y' && j > i && t[j + 1] in NUMEROS) { j++; continue; }
      else if (x === 'mil') { total += (actual || 1) * 1000; actual = 0; }
      else if (/^millon(es)?$/.test(x)) { total += (medio ? 0.5 : actual || 1) * 1_000_000; actual = 0; medio = false; }
      else break;
      palabras.push(x);
      j++;
    }
    const valor = total + actual;
    // "un", "una" sueltos son artículos ("un mercado"), no números
    if (palabras.length === 1 && ARTICULOS.has(palabras[0])) out.push(palabras[0]);
    else out.push(String(valor));
    i = Math.max(j, i + 1);
  }
  return out.join(' ');
}

const decimal = (s: string) => Number(s.replace(',', '.'));

type Monto = { valor: number; usd: boolean };

/** Busca el monto en un texto ya normalizado. Prefiere los que dicen la unidad (mil, millones, dólares). */
export function extraerMonto(t: string): Monto | null {
  const fuertes: Monto[] = [];
  const debiles: number[] = [];
  let resto = ` ${t} `;
  const consumir = (re: RegExp, f: (m: RegExpExecArray) => void) => {
    resto = resto.replace(re, (...args) => { f(args as unknown as RegExpExecArray); return ' § '; });
  };
  // Dólares
  consumir(/(?:us\$|usd|u\$s)\s*(\d+(?:[.,]\d+)?)/g, m => fuertes.push({ valor: decimal(m[1]), usd: true }));
  consumir(/(\d+(?:[.,]\d+)?)\s*(?:dolares|dolar|usd|dls)(?![a-z])/g, m => fuertes.push({ valor: decimal(m[1]), usd: true }));
  // Millones y miles
  consumir(/\$?\s*(\d+(?:[.,]\d+)?)\s*(?:millones|millon|mill|palos|palo|m)(?![a-z])/g, m => fuertes.push({ valor: decimal(m[1]) * 1_000_000, usd: false }));
  consumir(/\$?\s*(\d+(?:[.,]\d+)?)\s*(?:mil|k|lucas|luca|barras)(?![a-z])/g, m => fuertes.push({ valor: decimal(m[1]) * 1000, usd: false }));
  // Días ("el 15", "el 3 de diciembre"): no son montos
  consumir(/(?:\bel|\bdia)\s+(\d{1,2})(?!\d|[.,]\d)/g, () => {});
  // Con separadores de miles (54.345 o 54,345) o seguidos
  consumir(/(?<![a-z\d])\$?\s*(\d{1,3}(?:[.,]\d{3})+|\d+)(?![\d])/g, m => debiles.push(Number(m[1].replace(/[.,]/g, ''))));
  if (fuertes.length) return fuertes.reduce((a, b) => (b.valor > a.valor && b.usd === a.usd ? b : a));
  const grandes = debiles.filter(v => v >= 100);
  return grandes.length ? { valor: Math.max(...grandes), usd: false } : null;
}

/* ---------------- Fecha ---------------- */

const DIAS = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

const aFecha = (iso: string) => { const [y, m, d] = iso.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
const aIso = (d: Date) => d.toISOString().slice(0, 10);
const sumarDias = (iso: string, n: number) => { const d = aFecha(iso); d.setUTCDate(d.getUTCDate() + n); return aIso(d); };

export function extraerFecha(t: string, hoy: string): { fecha: string; explicita: boolean } {
  if (/\b(antier|anteayer|antes de ayer)\b/.test(t)) return { fecha: sumarDias(hoy, -2), explicita: true };
  if (/\b(ayer|anoche)\b/.test(t)) return { fecha: sumarDias(hoy, -1), explicita: true };
  const dia = new RegExp(`\\b(${DIAS.join('|')})\\b`).exec(t);
  if (dia) {
    const atras = (aFecha(hoy).getUTCDay() - DIAS.indexOf(dia[1]) + 7) % 7;
    return { fecha: sumarDias(hoy, -atras), explicita: true };
  }
  const conMes = new RegExp(`\\b(\\d{1,2}) de (${MESES.join('|')})\\b`).exec(t);
  const soloDia = /\bel (\d{1,2})(?!\d|[.,]\d|\s*(?:mil|k|millon|dolar|usd))/.exec(t);
  if (conMes || soloDia) {
    const d = Number((conMes ?? soloDia)![1]);
    const h = aFecha(hoy);
    let y = h.getUTCFullYear();
    let m = conMes ? MESES.indexOf(conMes[2]) : h.getUTCMonth();
    // Sin mes, un día que todavía no llega es del mes pasado; con mes, uno futuro es del año pasado
    const tentativa = new Date(Date.UTC(y, m, d));
    if (tentativa > h) { if (conMes) y -= 1; else m -= 1; }
    const f = new Date(Date.UTC(y, m, d));
    if (d >= 1 && d <= 31 && f.getUTCDate() === d) return { fecha: aIso(f), explicita: true };
  }
  return { fecha: hoy, explicita: /\bhoy\b/.test(t) };
}

/* ---------------- Tipo ---------------- */

const VERBO_INGRESO = /\b(me|nos) (pagaron|pago|consignaron|consigno|transfirieron|transfirio|depositaron|giraron|llego|llegaron|devolvieron|devolvio|reembolsaron|dieron|regalaron|abonaron)\b|\b(recibi|recibimos|cobre|cobramos|gane|ganamos|vendi|vendimos|entro|entraron|ingresaron)\b/;
const VERBO_EGRESO = /\b(compre|compramos|pague|pagamos|gaste|gastamos|me cobraron|nos cobraron|tanquee|tanqueamos|abone|abonamos|transferi|transferimos|consigne|di|dimos|invite|invitamos|pedi|pedimos|mercamos|merque)\b/;
const SUSTANTIVO_INGRESO = /\b(sueldo|salario|nomina|quincena|honorarios|bonificacion|pension|ingreso)\b/;

function extraerTipo(t: string, porDefecto: TipoInterpretado = 'egreso'): { tipo: TipoInterpretado; explicito: boolean } {
  if (VERBO_INGRESO.test(t)) return { tipo: 'ingreso', explicito: true };
  if (VERBO_EGRESO.test(t)) return { tipo: 'egreso', explicito: true };
  if (SUSTANTIVO_INGRESO.test(t)) return { tipo: 'ingreso', explicito: true };
  return { tipo: porDefecto, explicito: false };
}

/* ---------------- Medio de pago ---------------- */

const GENERICAS_TARJETA = new Set(['tarjeta', 'credito', 'de', 'la', 'el', 'tc', 'mi']);

function extraerMedio(t: string, tarjetas: ContextoInterpretar['tarjetas']): { medio: string | null; tarjetaId: number | null } {
  if (/\b(efectivo|cash|billete)\b/.test(t)) return { medio: MEDIO_EFECTIVO, tarjetaId: null };
  // Una tarjeta del cuaderno por su nombre ("con la Visa", "con la Falabella")
  for (const x of tarjetas) {
    const claves = normalizar(x.nombre).split(/[^a-z0-9]+/).filter(w => w.length >= 3 && !GENERICAS_TARJETA.has(w));
    if (claves.some(w => new RegExp(`\\b(con|en|por) (la |el |mi )?(tarjeta )?${w}\\b`).test(t))) return { medio: MEDIO_TARJETA, tarjetaId: x.id };
  }
  if (/\b(tarjeta|credito|visa|master|mastercard|amex|diners)\b/.test(t)) {
    const una = tarjetas.find(x => /visa|master|amex|diners/.test(normalizar(x.nombre)) && new RegExp(normalizar(x.nombre).match(/visa|master|amex|diners/)![0]).test(t));
    return { medio: MEDIO_TARJETA, tarjetaId: una?.id ?? null };
  }
  if (/\b(debito|transferencia|transferi|nequi|daviplata|pse|consignacion|consigne|consignaron|bancolombia|davivienda|bbva|banco)\b/.test(t)) return { medio: MEDIO_DEBITO, tarjetaId: null };
  return { medio: null, tarjetaId: null };
}

/* ---------------- Categoría e ítem ---------------- */

const VACIAS = new Set([
  'de', 'del', 'la', 'el', 'los', 'las', 'un', 'una', 'unos', 'unas', 'en', 'mi', 'mis', 'su', 'sus', 'para', 'por', 'con', 'que',
  'y', 'o', 'al', 'lo', 'le', 'me', 'nos', 'se', 'ya', 'hoy', 'ayer', 'antier', 'pesos', 'plata', 'gastos', 'gasto', 'pago', 'pagos',
  'compra', 'compras', 'otros', 'otras', 'total', 'mes', 'este', 'esta', 'ese', 'esa', 'tarjeta', 'credito', 'debito', 'efectivo',
  'mil', 'millones', 'millon', 'dolares', 'dolar', 'mensualidad', 'fijo', 'fijos', 'varios', 'extra', 'ingresos',
]);
const palabras = (s: string) => normalizar(s).split(/[^a-z0-9]+/).filter(w => w.length >= 3 && !VACIAS.has(w) && !VERBOS.has(w) && !/^\d+$/.test(w));
const parecidas = (a: string, b: string) => a === b || (a.length >= 4 && b.length >= 4 && (a.startsWith(b.slice(0, 5)) || b.startsWith(a.slice(0, 5))));

/** Qué tanto un nombre ("Gastos del hogar") aparece en las palabras de la frase: 0 a 1. */
function parecido(nombre: string, frase: string[]): number {
  const claves = palabras(nombre);
  if (!claves.length) return 0;
  const n = claves.filter(c => frase.some(f => parecidas(f, c))).length;
  return n / claves.length;
}

type Eleccion = { categoria: string; rubroId: number | null };

function elegirCategoria(
  t: string, frase: string[], tipo: TipoInterpretado, comercio: Comercio | null, ctx: ContextoInterpretar,
): Eleccion | null {
  const ingreso = tipo === 'ingreso';
  const rubros = ctx.rubros.filter(r => r.ingreso === ingreso);
  const cats = ctx.categorias.filter(c => c.ingreso === ingreso);
  const enCategoria = (cat: string) => rubros.filter(r => r.categoria === cat);
  const pistas = comercio ? new RegExp(comercio.pistas ?? PISTAS_GRUPO[comercio.grupo]) : null;
  const porPistas = (lista: typeof rubros, re: RegExp | null) => (re ? lista.find(r => re.test(normalizar(r.nombre))) : undefined);

  // 0. Un ítem con el nombre del comercio ("Spotify", "Netflix") es el más seguro
  if (comercio) {
    const propio = rubros.find(r => patronComercio(comercio).test(normalizar(r.nombre)));
    if (propio) return { categoria: propio.categoria, rubroId: propio.id };
  }

  // 1. Lo que dice la frase: un ítem ("arriendo", "mercado") o una categoría ("para hogar")
  let mejorRubro: (typeof rubros)[number] | undefined, puntajeRubro = 0;
  for (const r of rubros) { const p = parecido(r.nombre, frase); if (p > puntajeRubro) { puntajeRubro = p; mejorRubro = r; } }
  let mejorCat: (typeof cats)[number] | undefined, puntajeCat = 0;
  for (const c of cats) { const p = parecido(c.nombre, frase); if (p > puntajeCat) { puntajeCat = p; mejorCat = c; } }
  if (mejorRubro && puntajeRubro >= puntajeCat) return { categoria: mejorRubro.categoria, rubroId: mejorRubro.id };
  if (mejorCat) {
    // Dentro de la categoría dicha, el ítem lo dan el comercio o lo de la última vez
    const previo = ctx.historial.find(h => comercio && h.comercio === comercio.id && h.categoria === mejorCat!.nombre && h.rubro_id);
    const item = (previo && rubros.find(r => r.id === previo.rubro_id)) ?? porPistas(enCategoria(mejorCat.nombre), pistas);
    return { categoria: mejorCat.nombre, rubroId: item?.id ?? null };
  }

  // 2. Lo que usaron la última vez con este comercio
  if (comercio) {
    const previo = ctx.historial.find(h => h.comercio === comercio.id && h.tipo === tipo && cats.some(c => c.nombre === h.categoria));
    if (previo) return { categoria: previo.categoria, rubroId: previo.rubro_id && rubros.some(r => r.id === previo.rubro_id) ? previo.rubro_id : null };
  }

  // 3. Pistas: el sueldo en ingresos; el grupo del comercio en gastos
  const re = ingreso
    ? (/\b(sueldo|salario|nomina|quincena)\b/.test(t) ? /sueldo|salario|nomina|quincena/ : /\bprima\b/.test(t) ? /prima/ : null)
    : pistas;
  if (re) {
    const r = porPistas(rubros, re);
    if (r) return { categoria: r.categoria, rubroId: r.id };
    const c = cats.find(x => re.test(normalizar(x.nombre)));
    if (c) return { categoria: c.nombre, rubroId: null };
  }
  return null;
}

/* ---------------- Descripción ---------------- */

const VERBOS = new Set([
  'compre', 'compramos', 'pague', 'pagamos', 'gaste', 'gastamos', 'tanquee', 'tanqueamos', 'abone', 'abonamos', 'transferi',
  'consigne', 'pedi', 'pedimos', 'invite', 'invitamos', 'recibi', 'recibimos', 'cobre', 'gane', 'vendi', 'me', 'nos', 'pagaron',
  'consignaron', 'llego', 'llegaron', 'devolvieron', 'dieron', 'cobraron', 'merque', 'mercamos', 'di', 'dimos',
]);
const RELLENO = new Set(['el', 'la', 'los', 'las', 'un', 'una', 'unos', 'unas', 'en', 'de', 'del', 'mi', 'mis', 'por', 'con', 'para', 'al', 'y', 'que', 'hoy', 'ayer', 'antier']);
const SOBRA = /^(\$?[\d.,]+[kKmM]?|\$|mil|millones?|millon|pesos|dolares?|usd|lucas?|palos?|k|efectivo|tarjeta|credito|debito|transferencia|nequi|daviplata)$/;

function limpiarFrase(original: string): string {
  const crudas = original.trim().split(/\s+/);
  const quedan = crudas.filter(w => {
    const n = normalizar(w).replace(/[^a-z0-9$.,]/g, '');
    return n && !VERBOS.has(n) && !SOBRA.test(n) && !(n in NUMEROS) && !DIAS.includes(n);
  });
  while (quedan.length && RELLENO.has(normalizar(quedan[0]))) quedan.shift();
  while (quedan.length && RELLENO.has(normalizar(quedan.at(-1)!))) quedan.pop();
  const s = quedan.join(' ').replace(/[.,;:]+$/, '');
  return s ? s[0].toUpperCase() + s.slice(1) : '';
}

function describir(original: string, t: string, tipo: TipoInterpretado, comercio: Comercio | null, rubro: string | null, categoria: string | null): string {
  if (comercio) {
    const n = comercio.nombre;
    if (tipo === 'ingreso') return /devol|reembols/.test(t) ? `Devolución de ${n}` : `Ingreso de ${n}`;
    switch (comercio.grupo) {
      case 'suscripcion': return `Suscripción ${n}`;
      case 'combustible': return `Tanqueo en ${n}`;
      case 'servicio': return `Pago ${n}`;
      case 'domicilio': return `Pedido en ${n}`;
      case 'transporte': return `Viaje en ${n}`;
      default: return `Compra en ${n}`;
    }
  }
  if (rubro) return rubro;
  return limpiarFrase(original) || categoria || (tipo === 'ingreso' ? 'Ingreso' : 'Gasto');
}

/* ---------------- Todo junto ---------------- */

export function interpretar(frase: string, ctx: ContextoInterpretar): Interpretacion {
  const base = normalizar(frase).replace(/\s+/g, ' ').trim();
  // El medio va primero: "con la tarjeta Falabella" es una tarjeta, no una compra en Falabella
  const medioDicho = extraerMedio(palabrasANumeros(base), ctx.tarjetas);
  const nombreTarjeta = medioDicho.tarjetaId ? normalizar(ctx.tarjetas.find(x => x.id === medioDicho.tarjetaId)?.nombre ?? '') : '';
  // El comercio (y se quita del texto, para que "D1" u "Office 365" no se lean como montos)
  const comercio = ctx.comercios.find(x => patronComercio(x).test(base) && !(nombreTarjeta && patronComercio(x).test(nombreTarjeta))) ?? null;
  const sinComercio = comercio ? base.replace(patronComercio(comercio), ' ') : base;
  const t = palabrasANumeros(sinComercio);

  const { tipo, explicito } = extraerTipo(t, ctx.tipoPorDefecto);
  const monto = extraerMonto(t);
  const { fecha, explicita } = extraerFecha(t, ctx.hoy);
  let { medio, tarjetaId } = medioDicho;
  // Sin medio dicho: el de la última vez con ese comercio
  if (!medio && comercio) {
    const previo = ctx.historial.find(h => h.comercio === comercio.id);
    if (previo) { medio = previo.medio; tarjetaId = previo.tarjeta_id; }
  }

  const eleccion = elegirCategoria(t, palabras(sinComercio), tipo, comercio, ctx);
  const rubro = eleccion?.rubroId ? ctx.rubros.find(r => r.id === eleccion.rubroId) ?? null : null;

  let valor = monto ? Math.round(monto.usd ? monto.valor * (ctx.trm || 0) : monto.valor) : 0;
  let valorDelPlan = false;
  if (!valor && rubro && ctx.valorRubro) {
    const v = Math.round(ctx.valorRubro(rubro.id, tipo));
    if (v > 0) { valor = v; valorDelPlan = true; }
  }

  const faltantes: Interpretacion['faltantes'] = [];
  if (!valor) faltantes.push('valor');
  if (!eleccion) faltantes.push('categoria');

  return {
    tipo, tipoExplicito: explicito,
    valor, valorUsd: monto?.usd ? monto.valor : null, valorDelPlan,
    comercio,
    categoria: eleccion?.categoria ?? null,
    rubroId: eleccion?.rubroId ?? null,
    fecha, fechaExplicita: explicita,
    medio, tarjetaId,
    descripcion: describir(frase, t, tipo, comercio, rubro?.nombre ?? null, eleccion?.categoria ?? null),
    faltantes,
  };
}

/* ---------------- Marcas: qué partes de la frase se entendieron ---------------- */

export type TipoMarca = 'monto' | 'comercio' | 'categoria' | 'medio' | 'fecha';
/** Un pedazo de la frase (posiciones en el texto original) y lo que significa, para colorearlo mientras se escribe. */
export type Marca = { inicio: number; fin: number; tipo: TipoMarca };

const PALABRAS_NUMERO = [...Object.keys(NUMEROS), 'mil', 'millones', 'millon', 'medio'].sort((a, b) => b.length - a.length).join('|');
const RE_FECHA = new RegExp(String.raw`\b(?:hoy|ayer|anoche|antier|anteayer|antes de ayer|el (?:${DIAS.join('|')})|(?:el )?\d{1,2} de (?:${MESES.join('|')})|el \d{1,2}(?!\d|[.,]\d|\s*(?:mil|k|millon|dolar|usd|pesos)))\b`, 'g');
const RE_MONTO = new RegExp(String.raw`(?:us\$|usd|\$)?\s?\d[\d.,]*(?:\s?(?:millones|millon|mil|k|m|palos|palo|lucas|luca|pesos|dolares|dolar|usd))?(?![a-z\d])|\b(?:${PALABRAS_NUMERO})(?:\s+(?:y\s+)?(?:${PALABRAS_NUMERO}))*(?:\s+(?:pesos|dolares))?\b`, 'g');
const RE_MEDIO = /\b(?:con (?:la |el |mi )?(?:tarjeta(?: [a-z]+)?|visa|master(?:card)?|amex)|en efectivo|efectivo|por nequi|nequi|daviplata|por pse|pse|debito|transferencia|transferi)\b/g;

/**
 * Las partes de la frase que el intérprete entendió: el comercio, el monto, la fecha, el medio de pago y las
 * palabras que eligieron la categoría o el ítem. Sin solaparse (gana lo más específico).
 */
export function marcasFrase(frase: string, ctx: ContextoInterpretar, r?: Interpretacion): Marca[] {
  const t = normalizar(frase);
  // Las posiciones se toman del texto normalizado: solo sirven si mide lo mismo que el original
  if (t.length !== frase.length) return [];
  const marcas: Marca[] = [];
  const libre = (a: number, b: number) => marcas.every(m => b <= m.inicio || a >= m.fin);
  const poner = (a: number, b: number, tipo: TipoMarca) => { if (b > a && libre(a, b)) marcas.push({ inicio: a, fin: b, tipo }); };
  const todas = (re: RegExp, tipo: TipoMarca, valido: (s: string) => boolean = () => true) => {
    re.lastIndex = 0;
    for (let m = re.exec(t); m; m = re.exec(t)) {
      const s = m[0].replace(/^\s+/, ''), a = m.index + (m[0].length - s.length), b = a + s.trimEnd().length;
      if (valido(s.trim())) poner(a, b, tipo);
      if (m[0].length === 0) re.lastIndex++;
    }
  };
  // Comercio (el alias trae el separador de antes: se salta)
  if (r?.comercio) {
    const m = patronComercio(r.comercio).exec(t);
    if (m) { const lead = /^[^a-z0-9]/.test(m[0]) ? 1 : 0; poner(m.index + lead, m.index + m[0].length, 'comercio'); }
  }
  todas(RE_FECHA, 'fecha');
  todas(RE_MONTO, 'monto', s => !ARTICULOS.has(s) && !/^(y|medio)$/.test(s) && (/\d/.test(s) || s.split(/\s+/).some(w => w in NUMEROS && !ARTICULOS.has(w) || /^mil|millon/.test(w))));
  todas(RE_MEDIO, 'medio');
  // Las palabras que eligieron la categoría o el ítem
  const rubro = r?.rubroId ? ctx.rubros.find(x => x.id === r.rubroId) : undefined;
  const claves = palabras(`${rubro?.nombre ?? ''} ${r?.categoria ?? ''}`);
  if (claves.length) {
    const re = /[a-z0-9]+/g;
    for (let m = re.exec(t); m; m = re.exec(t)) {
      const w = m[0];
      if (w.length >= 3 && !VACIAS.has(w) && !VERBOS.has(w) && claves.some(c => parecidas(w, c))) poner(m.index, m.index + w.length, 'categoria');
    }
  }
  return marcas.sort((a, b) => a.inicio - b.inicio);
}
