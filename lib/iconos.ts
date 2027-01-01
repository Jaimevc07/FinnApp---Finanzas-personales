// Catálogo de íconos que el usuario puede elegir para categorías, rubros, metas, listas, deudas y eventos.
// Desde 2027-01 todos se dibujan como emoji de iPhone (components/ui/emoji.tsx). Se guarda la clave del catálogo
// (kebab-case, la de siempre) o el emoji que el usuario escribió. Si no hay ninguno, se sugiere por el nombre.
import type { LucideIcon } from 'lucide-react';
import { iconoEmoji } from '@/components/ui/emoji';
import { esEmoji } from './icono-valido';

export type OpcionIcono = { clave: string; nombre: string; emoji: string; icono: LucideIcon };

/** El mismo catálogo en emoji: así el ícono que eligió el usuario también manda cuando se muestra como emoji. */
const EMOJIS: Record<string, string> = {
  'piggy-bank': '🐷', wallet: '👛', coins: '🪙', banknote: '💵', 'hand-coins': '💸', 'credit-card': '💳', landmark: '🏦',
  vault: '🔐', 'trending-up': '📈', 'chart-line': '📊', bitcoin: '🪙', receipt: '🧾', target: '🎯', trophy: '🏆', gem: '💎',
  umbrella: '☂️', 'shield-check': '🛡️', scale: '⚖️', tag: '🏷️', 'calendar-days': '🗓️', sprout: '🌱', package: '📦',
  house: '🏠', 'building-2': '🏢', key: '🔑', bed: '🛏️', sofa: '🛋️', lamp: '💡', zap: '⚡', droplets: '💧', flame: '🔥',
  wifi: '🌐', tv: '📺', wrench: '🔧', 'washing-machine': '🧺', 'spray-can': '🧴',
  'shopping-cart': '🛒', 'shopping-basket': '🧺', utensils: '🍽️', coffee: '☕', pizza: '🍕', salad: '🥗', sandwich: '🥪',
  beef: '🥩', drumstick: '🍗', fish: '🐟', egg: '🥚', milk: '🥛', wheat: '🌾', carrot: '🥕', apple: '🍎', croissant: '🥐',
  cake: '🎂', cookie: '🍪', candy: '🍬', 'ice-cream-cone': '🍦', 'cup-soda': '🥤', beer: '🍺', wine: '🍷', martini: '🍸',
  car: '🚗', motorbike: '🏍️', bike: '🚲', fuel: '⛽', 'circle-parking': '🅿️', 'car-taxi-front': '🚕', bus: '🚌',
  'train-front': '🚆', plane: '✈️', luggage: '🧳', hotel: '🏨', ship: '🛳️', 'tree-palm': '🌴', mountain: '⛰️', tent: '⛺',
  globe: '🌎', map: '🗺️', 'heart-pulse': '🩺', stethoscope: '🩺', hospital: '🏥', pill: '💊', syringe: '💉', glasses: '👓',
  dumbbell: '🏋️', scissors: '✂️', sparkles: '✨', shirt: '👕', footprints: '👟', watch: '⌚', users: '👨‍👩‍👧', baby: '👶',
  heart: '❤️', 'hand-heart': '🤲', smile: '😊', gift: '🎁', 'party-popper': '🎉', church: '⛪', 'flower-2': '🌸', dog: '🐶',
  cat: '🐱', 'paw-print': '🐾', bone: '🦴', 'graduation-cap': '🎓', school: '🏫', 'book-open': '📖', briefcase: '💼',
  handshake: '🤝', store: '🏪', building: '🏢', laptop: '💻', smartphone: '📱', headphones: '🎧', camera: '📷',
  paintbrush: '🎨', 'list-checks': '📝', 'clipboard-list': '📋', calendar: '📅', 'gamepad-2': '🎮', music: '🎵', film: '🎬',
  clapperboard: '🎬', popcorn: '🍿', ticket: '🎟️', drama: '🎭', volleyball: '🏐', medal: '🏅', star: '⭐',
};

const o = (clave: string, nombre: string): OpcionIcono => {
  const emoji = EMOJIS[clave] ?? '📦';
  return { clave, nombre, emoji, icono: iconoEmoji(emoji) };
};

export const GRUPOS_ICONOS: { titulo: string; opciones: OpcionIcono[] }[] = [
  {
    titulo: 'Dinero y metas',
    opciones: [
      o('piggy-bank', 'Alcancía'), o('wallet', 'Billetera'), o('coins', 'Monedas'),
      o('banknote', 'Billete'), o('hand-coins', 'Préstamo'), o('credit-card', 'Tarjeta'),
      o('landmark', 'Banco'), o('vault', 'Caja fuerte'), o('trending-up', 'Inversión'),
      o('chart-line', 'Rendimiento'), o('bitcoin', 'Cripto'), o('receipt', 'Factura'),
      o('target', 'Meta'), o('trophy', 'Logro'), o('gem', 'Lujo'), o('umbrella', 'Emergencias'),
      o('shield-check', 'Seguro'), o('scale', 'Impuestos'), o('tag', 'Etiqueta'),
      o('calendar-days', 'Mensual'), o('sprout', 'Crecer'), o('package', 'Otros'),
    ],
  },
  {
    titulo: 'Hogar',
    opciones: [
      o('house', 'Casa'), o('building-2', 'Apartamento'), o('key', 'Arriendo'), o('bed', 'Cama'),
      o('sofa', 'Muebles'), o('lamp', 'Decoración'), o('zap', 'Luz'), o('droplets', 'Agua'),
      o('flame', 'Gas'), o('wifi', 'Internet'), o('tv', 'Televisión'), o('wrench', 'Arreglos'),
      o('washing-machine', 'Lavandería'), o('spray-can', 'Aseo'),
    ],
  },
  {
    titulo: 'Comida y mercado',
    opciones: [
      o('shopping-cart', 'Mercado'), o('shopping-basket', 'Canasta'), o('utensils', 'Restaurante'),
      o('coffee', 'Café'), o('pizza', 'Domicilios'), o('salad', 'Verduras'), o('sandwich', 'Almuerzo'),
      o('beef', 'Carne'), o('drumstick', 'Pollo'), o('fish', 'Pescado'), o('egg', 'Huevos'),
      o('milk', 'Lácteos'), o('wheat', 'Despensa'), o('carrot', 'Fruver'), o('apple', 'Frutas'),
      o('croissant', 'Panadería'), o('cake', 'Tortas'), o('cookie', 'Mecato'), o('candy', 'Dulces'),
      o('ice-cream-cone', 'Helado'), o('cup-soda', 'Bebidas'), o('beer', 'Cerveza'),
      o('wine', 'Vino'), o('martini', 'Cócteles'),
    ],
  },
  {
    titulo: 'Transporte y viajes',
    opciones: [
      o('car', 'Carro'), o('motorbike', 'Moto'), o('bike', 'Bicicleta'), o('fuel', 'Gasolina'),
      o('circle-parking', 'Parqueadero'), o('car-taxi-front', 'Taxi'), o('bus', 'Bus'),
      o('train-front', 'Metro'), o('plane', 'Avión'), o('luggage', 'Maleta'), o('hotel', 'Hotel'),
      o('ship', 'Crucero'), o('tree-palm', 'Playa'), o('mountain', 'Montaña'), o('tent', 'Camping'),
      o('globe', 'Exterior'), o('map', 'Paseo'),
    ],
  },
  {
    titulo: 'Salud y cuidado',
    opciones: [
      o('heart-pulse', 'Salud'), o('stethoscope', 'Médico'), o('hospital', 'Clínica'),
      o('pill', 'Droguería'), o('syringe', 'Vacunas'), o('glasses', 'Óptica'), o('dumbbell', 'Gimnasio'),
      o('scissors', 'Peluquería'), o('sparkles', 'Belleza'), o('shirt', 'Ropa'), o('footprints', 'Zapatos'),
      o('watch', 'Accesorios'),
    ],
  },
  {
    titulo: 'Familia y mascotas',
    opciones: [
      o('users', 'Familia'), o('baby', 'Bebé'), o('heart', 'Pareja'), o('hand-heart', 'Donaciones'),
      o('smile', 'Niños'), o('gift', 'Regalos'), o('party-popper', 'Celebración'), o('church', 'Boda'),
      o('flower-2', 'Flores'), o('dog', 'Perro'), o('cat', 'Gato'), o('paw-print', 'Mascotas'), o('bone', 'Veterinaria'),
    ],
  },
  {
    titulo: 'Estudio y trabajo',
    opciones: [
      o('graduation-cap', 'Estudios'), o('school', 'Colegio'), o('book-open', 'Libros'),
      o('briefcase', 'Sueldo'), o('handshake', 'Negocio'), o('store', 'Emprendimiento'),
      o('building', 'Oficina'), o('laptop', 'Computador'), o('smartphone', 'Celular'),
      o('headphones', 'Audífonos'), o('camera', 'Cámara'), o('paintbrush', 'Arte'),
      o('list-checks', 'Lista'), o('clipboard-list', 'Pendientes'), o('calendar', 'Agenda'),
    ],
  },
  {
    titulo: 'Ocio',
    opciones: [
      o('gamepad-2', 'Videojuegos'), o('music', 'Música'), o('film', 'Películas'), o('clapperboard', 'Streaming'),
      o('popcorn', 'Cine'), o('ticket', 'Entradas'), o('drama', 'Teatro'), o('volleyball', 'Deporte'),
      o('medal', 'Competencia'), o('star', 'Favorito'),
    ],
  },
];

const POR_CLAVE: Record<string, OpcionIcono> = Object.fromEntries(GRUPOS_ICONOS.flatMap(g => g.opciones).map(x => [x.clave, x]));

export const opcionIcono = (clave: string | null | undefined): OpcionIcono | undefined => (clave ? POR_CLAVE[clave] : undefined);

/** Íconos por defecto de las categorías del Excel y de las listas de mercado. */
const POR_NOMBRE: Record<string, string> = {
  'Ingresos Fijos': 'briefcase',
  'Ingresos Extra': 'gift',
  'Otros ingresos': 'coins',
  'Vivienda y Educación': 'house',
  'Alimentación y Hogar': 'utensils',
  'Transporte y Salud': 'bus',
  'Suscripciones Digitales': 'tv',
  'Obligaciones Fijas': 'landmark',
  'Ocio y Salidas': 'party-popper',
  'Cuidado Personal y Ropa': 'shirt',
  'Eventos y Viajes': 'plane',
  'Pago Deudas Tarjetas': 'credit-card',
  'Pago Deudas Créditos': 'hand-coins',
  'Ahorro y metas': 'piggy-bank',
  'Otros gastos': 'receipt',
  'Proteínas y Lácteos': 'milk',
  'Despensa y Panadería': 'wheat',
  'Verduras Básicas': 'carrot',
  'Aseo Hogar y Personal': 'spray-can',
  'Proteína Fresca Semanal': 'beef',
};

/** Sugerencias por palabras del nombre (el primer patrón que coincida gana). */
const PATRONES: [RegExp, string][] = [
  [/carro|auto(?!m)|veh[ií]culo/, 'car'],
  [/moto/, 'motorbike'],
  [/viaje|vacaci|paseo|tour/, 'plane'],
  [/playa|mar\b|caribe|cartagena|santa marta|san andr/, 'tree-palm'],
  [/casa|apartamento|vivienda|lote|finca/, 'house'],
  [/arriendo|alquiler/, 'key'],
  [/estudi|maestr|universi|curso|matr[ií]cula|semestre/, 'graduation-cap'],
  [/colegio|escuela|jard[ií]n/, 'school'],
  [/celular|tel[eé]fono|iphone/, 'smartphone'],
  [/computador|port[aá]til|laptop/, 'laptop'],
  [/emergencia|imprevisto|colch[oó]n/, 'umbrella'],
  [/seguro|p[oó]liza|soat/, 'shield-check'],
  [/salud|m[eé]dic|eps|prepagada|odont|dentista/, 'heart-pulse'],
  [/droguer|farmacia|medicament/, 'pill'],
  [/boda|matrimonio/, 'church'],
  [/beb[eé]|pañal|baby/, 'baby'],
  [/cumplea|regalo|navidad|prima|bono|aguinaldo/, 'gift'],
  [/fiesta|celebra|shower|evento/, 'party-popper'],
  [/mascota|perr|gat[oa]|veterin/, 'paw-print'],
  [/l[aá]cteo|leche|queso|yogur/, 'milk'],
  [/prote[ií]na|carne|res\b|cerdo/, 'beef'],
  [/pollo/, 'drumstick'],
  [/pescado|mariscos|at[uú]n/, 'fish'],
  [/huevo/, 'egg'],
  [/verdura|hortaliza|fruver/, 'carrot'],
  [/fruta/, 'apple'],
  [/despensa|granos|abarrote|enlatado/, 'wheat'],
  [/panader|pan\b/, 'croissant'],
  [/bebida|gaseosa|jugo/, 'cup-soda'],
  [/mercado|supermercado|compras/, 'shopping-cart'],
  [/almuerzo|restaurante|comida/, 'utensils'],
  [/caf[eé]/, 'coffee'],
  [/domicilio|pizza|rappi/, 'pizza'],
  [/torta|pastel/, 'cake'],
  [/mecato|dulce|snack/, 'cookie'],
  [/cerveza|trago|licor|bar\b/, 'beer'],
  [/gasolina|combustible|tanqueo/, 'fuel'],
  [/parqueadero|parqueo/, 'circle-parking'],
  [/taxi|uber|didi|transporte/, 'car-taxi-front'],
  [/bus|transmilenio|metro/, 'bus'],
  [/gimnasio|gym|deporte/, 'dumbbell'],
  [/luz|energ[ií]a|servicios/, 'zap'],
  [/agua|acueducto/, 'droplets'],
  [/\bgas\b/, 'flame'],
  [/internet|wifi|fibra/, 'wifi'],
  [/netflix|youtube|disney|prime|hbo|max\b|tv/, 'tv'],
  [/spotify|m[uú]sica|deezer/, 'music'],
  [/icloud|google one|nube/, 'laptop'],
  [/ropa|vestuario/, 'shirt'],
  [/zapato|tenis/, 'footprints'],
  [/barber|peluquer|cabello|uñas|manicure|skincare|belleza/, 'scissors'],
  [/sueldo|salario|n[oó]mina|honorario/, 'briefcase'],
  [/negocio|emprend|venta/, 'store'],
  [/inversi[oó]n|cdt|acciones|fondo de inv/, 'trending-up'],
  [/cripto|bitcoin/, 'bitcoin'],
  [/tarjeta|\btc\b|visa|master|amex/, 'credit-card'],
  [/cr[eé]dito|pr[eé]stamo|cuota|libre inversi/, 'hand-coins'],
  [/banco|mora|acuerdo/, 'landmark'],
  [/impuesto|predial|dian|renta/, 'scale'],
  [/ahorro|fondo|reserva/, 'piggy-bank'],
  [/ocio|salida|cine/, 'popcorn'],
  [/aseo|limpieza/, 'spray-can'],
];

export function sugerirIcono(nombre: string): string | null {
  const n = nombre.toLowerCase();
  for (const [re, clave] of PATRONES) if (re.test(n)) return clave;
  return null;
}

/** Nombres que piden un emoji más preciso que el ícono del catálogo (marcas y servicios comunes). */
const EMOJI_POR_NOMBRE: [RegExp, string][] = [
  [/icloud|google one|dropbox|nube/, '☁️'],
  [/tigo|claro|movistar|\bwom\b|celular|plan de datos|tel[eé]fono/, '📱'],
  [/netflix|youtube|disney|prime video|hbo|\bmax\b/, '📺'],
  [/spotify|deezer|apple music/, '🎧'],
  [/arriendo|alquiler|\bcasa\b|vivienda/, '🏠'],
  [/\bluz\b|energ[ií]a/, '💡'],
  [/sueldo|salario|n[oó]mina/, '💰'],
  [/\bprima/, '🎁'],
  [/cr[eé]dito|pr[eé]stamo|\bcuota\b/, '💸'],
  [/tarjeta|\btc\b/, '💳'],
];

/** Emoji sugerido solo por el nombre (también para los comercios sin ícono propio). */
export function emojiPorNombre(nombre: string): string | null {
  const n = nombre.toLowerCase();
  for (const [re, emoji] of EMOJI_POR_NOMBRE) if (re.test(n)) return emoji;
  const clave = sugerirIcono(nombre);
  return clave ? EMOJIS[clave] ?? null : null;
}

/** ¿Lo guardado es un ícono que se puede mostrar? (clave del catálogo o emoji escrito por el usuario) */
const valido = (v: string | null | undefined): v is string => !!v && (!!POR_CLAVE[v] || esEmoji(v));

/** Emoji de una clave del catálogo, o el emoji mismo si lo escribió el usuario. */
export const emojiDe = (claveOEmoji: string): string => EMOJIS[claveOEmoji] ?? (esEmoji(claveOEmoji) ? claveOEmoji : '📦');

/** Ícono a mostrar (clave o emoji): el elegido; si no, el del nombre exacto; si no, uno sugerido por palabras; si no, el de respaldo. */
export function claveIcono(elegido: string | null | undefined, nombre: string, respaldo: string): string {
  if (valido(elegido)) return elegido;
  if (POR_NOMBRE[nombre]) return POR_NOMBRE[nombre];
  const n = nombre.toLowerCase();
  for (const [re, emoji] of EMOJI_POR_NOMBRE) if (re.test(n)) return emoji;
  return sugerirIcono(nombre) ?? respaldo;
}

/** Nombre legible de lo que se muestra ("Arriendo", o el emoji si lo escribió el usuario). */
export const nombreIcono = (claveOEmoji: string): string => POR_CLAVE[claveOEmoji]?.nombre ?? claveOEmoji;

export function resolverIcono(elegido: string | null | undefined, nombre: string, respaldo: string): LucideIcon {
  return iconoEmoji(emojiDe(claveIcono(elegido, nombre, respaldo)));
}

type ConIcono = { icono: string | null; nombre: string };

export const iconoCategoria = (c: ConIcono) => resolverIcono(c.icono, c.nombre, 'package');
export const iconoMeta = (m: ConIcono) => resolverIcono(m.icono, m.nombre, 'target');
export const iconoLista = (l: ConIcono) => resolverIcono(l.icono, l.nombre, 'list-checks');

/** Emoji de un rubro: el elegido; si no, uno por su nombre; si no, el de su categoría. */
export function emojiRubro(r: ConIcono, categoria?: ConIcono): string {
  if (valido(r.icono)) return emojiDe(r.icono);
  return emojiPorNombre(r.nombre) ?? (categoria ? emojiDe(claveIcono(categoria.icono, categoria.nombre, 'package')) : '📦');
}

/** Deudas, viajes, eventos y rubros del presupuesto: el emoji del rubro, o el de su categoría. */
export function iconoRubro(r: ConIcono, categoria?: ConIcono): LucideIcon {
  return iconoEmoji(emojiRubro(r, categoria));
}

/** Ícono de una categoría por su nombre (movimientos y productos de las listas). */
export function iconoDe(categoria: string, categorias: ConIcono[] = []): LucideIcon {
  const c = categorias.find(x => x.nombre === categoria);
  return c ? iconoCategoria(c) : resolverIcono(null, categoria, 'package');
}
