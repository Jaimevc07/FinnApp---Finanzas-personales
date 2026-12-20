// Catálogo de comercios, suscripciones y servicios de Colombia que la app reconoce al registrar un movimiento
// ("compré 54.345 en el Ara", "pagué Spotify"). Cada uno trae cómo se le dice (alias), su grupo, el color de
// marca para su logo o monograma y pistas para encontrar la categoría del cuaderno.
// Este archivo no importa nada en tiempo de ejecución: así lo pueden correr las pruebas con `node --test`.
// Para agregar un comercio basta una línea en COMERCIOS (los más específicos van antes: "uber eats" antes que "uber").

export type GrupoComercio =
  | 'supermercado' | 'tienda' | 'drogueria' | 'domicilio' | 'transporte' | 'combustible' | 'suscripcion' | 'servicio';

export type Comercio = {
  id: string;
  nombre: string;
  /** Cómo se le dice, en minúsculas y sin tildes (expresión regular). Se busca como palabra completa. */
  alias: string;
  grupo: GrupoComercio;
  /** Fondo del logo o del monograma */
  color: string;
  /** Color de la letra del monograma (blanco si no se dice) */
  tinta?: string;
  /** Letras del monograma cuando no hay logo libre */
  sigla?: string;
  /** Clave de lib/logos-marcas.ts (Simple Icons, CC0) */
  logo?: string;
  /** Imagen propia del logo en public/comercios/ (p. ej. "exito.png"): el ícono oficial del sitio de la marca.
   *  Gana sobre `logo` y la sigla. */
  imagen?: string;
  /** Normalmente se cobra en dólares (suscripciones de afuera) */
  usd?: boolean;
  /** Palabras para encontrar la categoría o el ítem del cuaderno (expresión regular, sin tildes) */
  pistas?: string;
};

const c = (id: string, nombre: string, alias: string, grupo: GrupoComercio, color: string, extra: Partial<Comercio> = {}): Comercio =>
  ({ id, nombre, alias, grupo, color, ...extra });

export const COMERCIOS: Comercio[] = [
  // Supermercados
  c('exito', 'Éxito', 'exito|almacenes exito|exito express', 'supermercado', '#FFE600', { tinta: '#111113', sigla: 'É', imagen: 'exito.png' }),
  c('carulla', 'Carulla', 'carulla', 'supermercado', '#00843D', { sigla: 'C' }),
  c('olimpica', 'Olímpica', 'olimpica|sao', 'supermercado', '#E30613', { sigla: 'O', imagen: 'olimpica.png' }),
  c('ara', 'Ara', 'ara|tiendas ara|jeronimo martins', 'supermercado', '#F7A21B', { sigla: 'A', imagen: 'ara.png' }),
  c('d1', 'D1', 'd1|d 1|tiendas d1|d uno', 'supermercado', '#E30613', { sigla: 'D1', imagen: 'd1.png' }),
  c('justo-y-bueno', 'Justo & Bueno', 'justo (y|&) bueno|justo y bueno', 'supermercado', '#F7941D', { sigla: 'JB' }),
  c('jumbo', 'Jumbo', 'jumbo', 'supermercado', '#009B3A', { sigla: 'J', imagen: 'jumbo.png' }),
  c('makro', 'Makro', 'makro', 'supermercado', '#FFE500', { tinta: '#D6001C', sigla: 'M' }),
  c('pricesmart', 'PriceSmart', 'price ?smart', 'supermercado', '#0061A8', { sigla: 'PS' }),
  c('surtimax', 'Surtimax', 'surtimax', 'supermercado', '#F58220', { sigla: 'S' }),
  c('superinter', 'Super Inter', 'super ?inter', 'supermercado', '#E2231A', { sigla: 'SI' }),
  c('colsubsidio', 'Colsubsidio', 'colsubsidio', 'supermercado', '#009FE3', { sigla: 'C', imagen: 'colsubsidio.png' }),
  c('cafam', 'Cafam', 'cafam', 'supermercado', '#00A859', { sigla: 'C', imagen: 'cafam.png' }),
  c('euro', 'Euro', 'euro supermercados|supermercados euro|supereuro', 'supermercado', '#003DA5', { sigla: 'E' }),
  c('isimo', 'Ísimo', 'isimo', 'supermercado', '#E30613', { sigla: 'Í' }),
  c('oxxo', 'Oxxo', 'oxxo', 'supermercado', '#E30613', { tinta: '#FFE600', sigla: 'OX' }),
  c('dollarcity', 'Dollarcity', 'dollar ?city|dolar ?city', 'tienda', '#00A859', { sigla: 'DC' }),

  // Tiendas
  c('alkosto', 'Alkosto', 'alkosto', 'tienda', '#F47920', { sigla: 'A', pistas: 'tecnolog|hogar|electro|compras', imagen: 'alkosto.png' }),
  c('ktronix', 'Ktronix', 'ktronix', 'tienda', '#E30613', { sigla: 'K', pistas: 'tecnolog|electro|compras', imagen: 'ktronix.png' }),
  c('falabella', 'Falabella', 'falabella', 'tienda', '#9BC31C', { tinta: '#111113', sigla: 'F', imagen: 'falabella.png' }),
  c('homecenter', 'Homecenter', 'homecenter|home center|sodimac', 'tienda', '#F37021', { sigla: 'H', pistas: 'hogar|arreglo|mantenimiento|casa', imagen: 'homecenter.png' }),
  c('ikea', 'IKEA', 'ikea', 'tienda', '#0058A3', { logo: 'ikea', pistas: 'hogar|mueble|casa' }),
  c('mercadolibre', 'Mercado Libre', 'mercado ?libre|meli', 'tienda', '#FFE600', { tinta: '#2D3277', sigla: 'ML', imagen: 'mercadolibre.png' }),
  c('amazon', 'Amazon', 'amazon(?! prime)', 'tienda', '#232F3E', { tinta: '#FF9900', sigla: 'a', imagen: 'amazon.png' }),
  c('temu', 'Temu', 'temu', 'tienda', '#FB7701', { sigla: 'T', imagen: 'temu.png' }),
  c('shein', 'Shein', 'shein', 'tienda', '#111113', { sigla: 'S', pistas: 'ropa|vestuario', imagen: 'shein.png' }),
  c('zara', 'Zara', 'zara', 'tienda', '#000000', { logo: 'zara', pistas: 'ropa|vestuario' }),
  c('arturo-calle', 'Arturo Calle', 'arturo calle', 'tienda', '#1D1D1B', { sigla: 'AC', pistas: 'ropa|vestuario', imagen: 'arturo-calle.png' }),
  c('koaj', 'Koaj', 'koaj', 'tienda', '#111113', { sigla: 'K', pistas: 'ropa|vestuario', imagen: 'koaj.png' }),
  c('tennis', 'Tennis', 'tennis', 'tienda', '#111113', { sigla: 'T', pistas: 'ropa|vestuario' }),
  c('flamingo', 'Flamingo', 'flamingo', 'tienda', '#EC008C', { sigla: 'F', imagen: 'flamingo.png' }),
  c('panamericana', 'Panamericana', 'panamericana', 'tienda', '#E30613', { sigla: 'P', pistas: 'estudio|colegio|educa|papeler' }),

  // Droguerías
  c('cruz-verde', 'Cruz Verde', 'cruz verde', 'drogueria', '#00A651', { sigla: 'CV' }),
  c('la-rebaja', 'La Rebaja', 'la rebaja|drogas la rebaja|drogueria la rebaja', 'drogueria', '#E30613', { sigla: 'R' }),
  c('farmatodo', 'Farmatodo', 'farmatodo', 'drogueria', '#0057B8', { sigla: 'F', imagen: 'farmatodo.png' }),
  c('pasteur', 'Pasteur', 'pasteur', 'drogueria', '#0072BC', { sigla: 'P' }),
  c('locatel', 'Locatel', 'locatel', 'drogueria', '#00A651', { sigla: 'L', imagen: 'locatel.png' }),

  // Domicilios
  c('rappi', 'Rappi', 'rappi', 'domicilio', '#FF441F', { sigla: 'R', imagen: 'rappi.png' }),
  c('uber-eats', 'Uber Eats', 'uber ?eats', 'domicilio', '#06C167', { logo: 'ubereats' }),
  c('didi-food', 'DiDi Food', 'didi ?food', 'domicilio', '#FF7D41', { sigla: 'DF', imagen: 'didi-food.png' }),

  // Transporte
  c('uber', 'Uber', 'uber', 'transporte', '#000000', { logo: 'uber' }),
  c('didi', 'DiDi', 'didi', 'transporte', '#FF7D41', { sigla: 'D', imagen: 'didi.png' }),
  c('cabify', 'Cabify', 'cabify', 'transporte', '#7145D6', { sigla: 'C', imagen: 'cabify.png' }),
  c('indrive', 'inDrive', 'in ?drive|indriver', 'transporte', '#C1F11D', { tinta: '#111113', sigla: 'iD', imagen: 'indrive.png' }),
  c('picap', 'Picap', 'picap', 'transporte', '#FFD100', { tinta: '#111113', sigla: 'P', imagen: 'picap.png' }),
  c('transmilenio', 'TransMilenio', 'transmilenio|tullave|tu llave|sitp', 'transporte', '#C8102E', { sigla: 'TM' }),
  c('metro', 'Metro', 'metro de medellin|metro|civica', 'transporte', '#00843D', { sigla: 'M' }),

  // Combustible
  c('terpel', 'Terpel', 'terpel', 'combustible', '#E31B23', { tinta: '#FFD100', sigla: 'T', imagen: 'terpel.png' }),
  c('primax', 'Primax', 'primax', 'combustible', '#FFD100', { tinta: '#E1251B', sigla: 'P' }),
  c('texaco', 'Texaco', 'texaco', 'combustible', '#E31837', { sigla: 'T' }),
  c('biomax', 'Biomax', 'biomax', 'combustible', '#009639', { sigla: 'B' }),
  c('mobil', 'Mobil', 'mobil', 'combustible', '#ED1C24', { sigla: 'M', imagen: 'mobil.png' }),

  // Suscripciones
  c('netflix', 'Netflix', 'netflix', 'suscripcion', '#000000', { logo: 'netflix' }),
  c('youtube-music', 'YouTube Music', 'youtube music|yt music', 'suscripcion', '#FF0000', { logo: 'youtubemusic', pistas: 'musica|suscrip|streaming|digital|entreten' }),
  c('youtube', 'YouTube Premium', 'youtube premium|youtube|yt premium', 'suscripcion', '#FF0000', { logo: 'youtube' }),
  c('spotify', 'Spotify', 'spotify', 'suscripcion', '#1ED760', { logo: 'spotify', pistas: 'musica|suscrip|streaming|digital|entreten' }),
  c('disney', 'Disney+', 'disney ?(\\+|plus)?|disneyplus|star ?\\+', 'suscripcion', '#113CCF', { sigla: 'D+', imagen: 'disney.png' }),
  c('max', 'Max', 'hbo ?max|hbo|max', 'suscripcion', '#002BE7', { logo: 'max' }),
  c('prime-video', 'Prime Video', 'prime ?video|amazon prime|prime', 'suscripcion', '#00A8E1', { sigla: 'P', imagen: 'prime-video.png' }),
  c('paramount', 'Paramount+', 'paramount ?(\\+|plus)?', 'suscripcion', '#0064FF', { logo: 'paramountplus' }),
  c('crunchyroll', 'Crunchyroll', 'crunchyroll|crunchy', 'suscripcion', '#FF5E00', { logo: 'crunchyroll' }),
  c('deezer', 'Deezer', 'deezer', 'suscripcion', '#A238FF', { logo: 'deezer', pistas: 'musica|suscrip|streaming|digital' }),
  c('apple-music', 'Apple Music', 'apple music', 'suscripcion', '#FA243C', { logo: 'applemusic', pistas: 'musica|suscrip|streaming|digital' }),
  c('apple-tv', 'Apple TV+', 'apple ?tv ?\\+?', 'suscripcion', '#000000', { logo: 'appletv' }),
  c('icloud', 'iCloud+', 'i ?cloud ?\\+?|almacenamiento de apple', 'suscripcion', '#3693F3', { logo: 'icloud', pistas: 'nube|almacenamiento|suscrip|tecnolog|digital' }),
  c('apple', 'Apple', 'apple|app store|appstore|apple one', 'suscripcion', '#000000', { logo: 'apple' }),
  c('google-one', 'Google One', 'google one|google drive|almacenamiento de google', 'suscripcion', '#4285F4', { logo: 'googledrive', pistas: 'nube|almacenamiento|suscrip|tecnolog|digital' }),
  c('gemini', 'Gemini', 'gemini|google ai', 'suscripcion', '#8E75B2', { logo: 'googlegemini', usd: true, pistas: '\\bia\\b|inteligencia|herramienta|suscrip|tecnolog|digital|trabajo' }),
  c('google', 'Google', 'google play|google', 'suscripcion', '#4285F4', { logo: 'google' }),
  c('claude', 'Claude', 'claude|anthropic', 'suscripcion', '#D97757', { logo: 'claude', usd: true, pistas: '\\bia\\b|inteligencia|herramienta|suscrip|tecnolog|digital|trabajo' }),
  c('chatgpt', 'ChatGPT', 'chat ?gpt|openai|gpt', 'suscripcion', '#10A37F', { sigla: 'G', usd: true, pistas: '\\bia\\b|inteligencia|herramienta|suscrip|tecnolog|digital|trabajo', imagen: 'chatgpt.png' }),
  c('perplexity', 'Perplexity', 'perplexity', 'suscripcion', '#1FB8CD', { logo: 'perplexity', usd: true, pistas: '\\bia\\b|inteligencia|herramienta|suscrip|tecnolog|digital' }),
  c('microsoft-365', 'Microsoft 365', 'microsoft 365|office 365|office|microsoft', 'suscripcion', '#D83B01', { sigla: 'M', pistas: 'herramienta|suscrip|tecnolog|digital|trabajo', imagen: 'microsoft-365.png' }),
  c('canva', 'Canva', 'canva', 'suscripcion', '#00C4CC', { sigla: 'C', pistas: 'herramienta|suscrip|digital|trabajo', imagen: 'canva.png' }),
  c('notion', 'Notion', 'notion', 'suscripcion', '#000000', { logo: 'notion', usd: true, pistas: 'herramienta|suscrip|digital|trabajo' }),
  c('duolingo', 'Duolingo', 'duolingo', 'suscripcion', '#58CC02', { logo: 'duolingo', pistas: 'educa|estudio|curso|suscrip|digital' }),
  c('xbox', 'Xbox Game Pass', 'xbox|game ?pass', 'suscripcion', '#107C10', { sigla: 'X', pistas: 'juego|ocio|entreten|suscrip|digital', imagen: 'xbox.png' }),
  c('playstation', 'PlayStation Plus', 'playstation|ps ?plus|psn|play station', 'suscripcion', '#0070D1', { logo: 'playstation', pistas: 'juego|ocio|entreten|suscrip|digital' }),
  c('twitch', 'Twitch', 'twitch', 'suscripcion', '#9146FF', { logo: 'twitch' }),
  c('smart-fit', 'Smart Fit', 'smart ?fit|smartfit', 'suscripcion', '#FFC600', { tinta: '#111113', sigla: 'SF', pistas: 'gimnasio|gym|deporte|salud|suscrip', imagen: 'smart-fit.png' }),
  c('bodytech', 'Bodytech', 'bodytech|body tech', 'suscripcion', '#E30613', { sigla: 'B', pistas: 'gimnasio|gym|deporte|salud|suscrip' }),
  c('directv', 'DirecTV', 'directv|direc tv|directv go', 'suscripcion', '#00A6D6', { sigla: 'TV' }),

  // Servicios
  c('claro', 'Claro', 'claro(?! *,)(?! que)', 'servicio', '#DA291C', { sigla: 'C', imagen: 'claro.png' }),
  c('movistar', 'Movistar', 'movistar', 'servicio', '#019DF4', { logo: 'movistar' }),
  c('tigo', 'Tigo', 'tigo', 'servicio', '#00377B', { sigla: 'T', imagen: 'tigo.png' }),
  c('wom', 'WOM', 'wom', 'servicio', '#5B2C83', { sigla: 'W' }),
  c('etb', 'ETB', 'etb', 'servicio', '#0072CE', { sigla: 'E' }),
  c('enel', 'Enel', 'enel|codensa', 'servicio', '#E5007D', { sigla: 'E', pistas: 'luz|energia|servicios' }),
  c('epm', 'EPM', 'epm', 'servicio', '#009540', { sigla: 'EPM', pistas: 'servicios|luz|energia|agua', imagen: 'epm.png' }),
  c('vanti', 'Vanti', 'vanti|gas natural', 'servicio', '#FF6B00', { sigla: 'V', pistas: '\\bgas\\b|servicios', imagen: 'vanti.png' }),
  c('acueducto', 'Acueducto', 'acueducto|eaab', 'servicio', '#0072BC', { sigla: 'A', pistas: 'agua|acueducto|servicios' }),
  c('air-e', 'Air-e', 'air ?-?e', 'servicio', '#00A3E0', { sigla: 'A', pistas: 'luz|energia|servicios' }),
  c('celsia', 'Celsia', 'celsia', 'servicio', '#F7A600', { tinta: '#111113', sigla: 'C', pistas: 'luz|energia|servicios', imagen: 'celsia.png' }),
  c('emcali', 'Emcali', 'emcali', 'servicio', '#0067B1', { sigla: 'E', pistas: 'servicios|luz|agua', imagen: 'emcali.png' }),
  c('mercado-pago', 'Mercado Pago', 'mercado ?pago', 'tienda', '#00B1EA', { logo: 'mercadopago' }),
];

/** Pistas por grupo para encontrar la categoría o el ítem del cuaderno, cuando el comercio no trae las suyas. */
export const PISTAS_GRUPO: Record<GrupoComercio, string> = {
  supermercado: 'mercado|supermercado|alimenta|comida|despensa|hogar',
  tienda: 'compras|hogar|ropa|vestuario|tecnolog|otros',
  drogueria: 'droguer|farmacia|medicament|salud',
  domicilio: 'domicilio|restaurante|comida|salida|ocio',
  transporte: 'transporte|taxi|movilidad|uber',
  combustible: 'combustible|gasolina|tanqueo|transporte|carro|vehiculo',
  suscripcion: 'suscrip|streaming|plataforma|digital|entreten|ocio|servicios',
  servicio: 'celular|telefon|internet|servicios|plan',
};

/** Minúsculas y sin tildes, para comparar como habla la gente ("Olímpica" = "olimpica"). */
export function normalizar(s: string): string {
  return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ñ/g, 'n');
}

const PATRONES = new Map<string, RegExp>();
/** Expresión del alias como palabra completa (no reconoce "ara" dentro de "para"). */
export function patronComercio(x: Comercio): RegExp {
  let re = PATRONES.get(x.id);
  if (!re) {
    re = new RegExp(`(?:^|[^a-z0-9])(?:${x.alias})(?![a-z0-9])`);
    PATRONES.set(x.id, re);
  }
  return re;
}

/** El primer comercio del catálogo que aparece en el texto. */
export function detectarComercio(texto: string, catalogo: Comercio[] = COMERCIOS): Comercio | null {
  const t = normalizar(texto);
  return catalogo.find(x => patronComercio(x).test(t)) ?? null;
}

export const comercioPorId = (id: string | null | undefined, catalogo: Comercio[] = COMERCIOS): Comercio | null =>
  (id ? catalogo.find(x => x.id === id) ?? null : null);

/** Comercio de un movimiento: el guardado o, en movimientos viejos, el que se reconozca en la descripción. */
export function comercioDeMovimiento(m: { comercio?: string | null; descripcion: string }, catalogo: Comercio[] = COMERCIOS): Comercio | null {
  return comercioPorId(m.comercio, catalogo) ?? detectarComercio(m.descripcion, catalogo);
}
