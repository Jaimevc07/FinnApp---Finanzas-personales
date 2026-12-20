// Tipos compartidos entre el servidor (SQLite) y el cliente.

export type Seccion = 'ingreso' | 'operativo' | 'evento' | 'deuda' | 'ahorro';
export const SECCIONES: Seccion[] = ['ingreso', 'operativo', 'evento', 'deuda', 'ahorro'];
export type TipoMovimiento = 'ingreso' | 'egreso';
export type EstadoCompra = 'Pendiente' | 'Comprado' | 'Ajustar';
export type ModoMeta = 'aportes' | 'caja';
export type ModoRestablecer = 'ceros' | 'vacio' | 'excel';

export type Config = {
  hogar: string;
  trm: number;
  trm_referencia: number;
  /** Dinero en cuenta al empezar el plan: se suma a la caja acumulada. */
  saldo_inicial: number;
  ingreso_2028: number;
  operativo_2028: number;
  cuota_carro_2028: number;
  nota_2028: string;
  /** '1' = plan sin fecha de fin: al abrir el cuaderno se agregan solos los meses hasta el próximo */
  plan_indefinido?: string;
};

export const CONFIG_NUMERICA: (keyof Config)[] = [
  'trm', 'trm_referencia', 'saldo_inicial', 'ingreso_2028', 'operativo_2028', 'cuota_carro_2028',
];

export type Periodo = { id: string; etiqueta: string; cobro: string; orden: number };

export type Categoria = {
  id: number;
  nombre: string;
  seccion: Seccion;
  control: string | null;
  orden: number;
  /** Ícono elegido (clave de lib/iconos.ts). Nulo = se sugiere por el nombre. */
  icono: string | null;
};

export type Rubro = {
  id: number;
  categoria_id: number;
  nombre: string;
  orden: number;
  /** Deuda en dólares: si existe, las celdas "auto" calculan el saldo restante con la TRM. */
  saldo_usd: number | null;
  /** Deuda en pesos: saldo pendiente al inicio del plan. */
  saldo: number | null;
  /** Interés mensual de la deuda, en % (p. ej. 2.1). */
  tasa: number | null;
  /** Cupo total si la deuda es una tarjeta de crédito (en pesos). */
  cupo: number | null;
  /** Esta deuda es parte de otra tarjeta y usa su cupo (p. ej. la parte en dólares de la misma tarjeta). */
  cupo_de: number | null;
  /** Tarjeta de crédito: día de corte del extracto y día límite de pago (1–31) */
  dia_corte?: number | null;
  dia_pago?: number | null;
  /** true: se repite todos los meses · false: solo aparece en los meses que tienen valor (primas, bonos, pagos únicos). */
  recurrente: boolean;
  icono: string | null;
  /** Fijo (se paga completo) o flexible (se gasta de a poco). Nulo = como su categoría. */
  control?: ControlRubro | null;
  /** Ingreso diario: valor por día. El valor de cada mes = por_dia × días de cobro del mes. Nulo = por mes. */
  por_dia?: number | null;
  /** Qué días llega el ingreso diario */
  dias_cobro?: DiasCobro | null;
};

export type ControlRubro = 'fijo' | 'flexible';

export type Celda = { valor: number; auto: boolean };

export type Meta = {
  id: number;
  nombre: string;
  detalle: string;
  objetivo: number;
  /** Mes en que se quiere lograr (AAAA-MM), dentro o después del plan. Nulo = último mes del plan. */
  periodo_objetivo: string | null;
  /** aportes: se ahorra con un rubro mensual del presupuesto · caja: se mide contra la caja que sobra */
  modo: ModoMeta;
  /** Lo que ya está ahorrado antes del plan */
  ahorrado: number;
  /** Rubro de aportes (sección ahorro) cuando modo = aportes */
  rubro_id: number | null;
  orden: number;
  icono: string | null;
  /** En pausa desde este mes (AAAA-MM): no se aporta ni se le reserva caja. Nulo = activa */
  pausada_desde: string | null;
  /** Aporte mensual que tenía al pausarla, para sugerirlo al reanudar */
  aporte_pausado: number | null;
};

export type Lista = {
  id: number;
  nombre: string;
  /** Si está vinculada, el presupuesto es el valor de ese rubro en el mes seleccionado. */
  rubro_id: number | null;
  /** Presupuesto fijo cuando no hay rubro vinculado (0 = sin presupuesto). */
  presupuesto: number;
  orden: number;
  icono: string | null;
};

export type ItemLista = {
  id: number;
  lista_id: number;
  categoria: string;
  producto: string;
  cantidad: number;
  precio: number;
  estado: EstadoCompra;
  orden: number;
  /** Miembro que lo agregó y el último que lo cambió (usuario_id) */
  creado_por?: string | null;
  editado_por?: string | null;
};

export type Movimiento = {
  id: number;
  fecha: string; // AAAA-MM-DD: el día en que entró o salió la plata
  /** Mes del presupuesto en que cuenta (AAAA-MM). Puede ser distinto al de la fecha: un sueldo del 25 Nov que cubre Dic. */
  mes: string;
  tipo: TipoMovimiento;
  descripcion: string;
  categoria: string;
  medio: string;
  valor: number;
  /** Tarjeta de crédito (rubro de deuda con cupo) con que se pagó, si aplica. */
  tarjeta_id: number | null;
  /** Ítem del presupuesto al que corresponde (p. ej. "Combustible" en "Transporte y Salud") */
  rubro_id?: number | null;
  /** Comercio del catálogo (lib/comercios.ts): "ara", "spotify"… Nulo = se reconoce por la descripción. */
  comercio?: string | null;
  /** Cuándo y quién lo registró; cuándo y quién lo editó por última vez (usuario_id de miembros) */
  creado?: string;
  creado_por?: string | null;
  editado?: string | null;
  editado_por?: string | null;
  /** Negocio: ingreso que resume las ventas cobradas de un día con un medio de pago. No se edita a mano. */
  ventas_dia?: boolean;
};

/** Permiso en un cuaderno: propietario (todo y la gente), editor (ver y editar) o lector (solo ver). */
export type Permiso = 'propietario' | 'editor' | 'lector';

/** Persona en el cuaderno actual (cuenta de Supabase Auth). */
export type Miembro = {
  usuario_id: string;
  nombre: string;
  correo: string;
  /** admin = administra la app (puede poner contraseñas nuevas); miembro = cuenta normal */
  rol: 'admin' | 'miembro';
  /** Sigue en el cuaderno (al quitar a alguien sus registros conservan su nombre) */
  activo: boolean;
  permiso: Permiso;
};

/** Cuaderno en el que se trabaja: sus datos y su gente son independientes de los demás. */
export type CuadernoActivo = { id: number; nombre: string; icono: string | null; permiso: Permiso; tipo?: TipoCuaderno };

/** Hogar: presupuesto, deudas, metas y listas. Negocio: productos, pedidos con pago y carta por QR. */
export type TipoCuaderno = 'hogar' | 'negocio';

/** Invitación pendiente a un cuaderno (el enlace lleva el token). */
export type Invitacion = {
  id: number;
  correo: string;
  permiso: Exclude<Permiso, 'propietario'>;
  token: string;
  creado: string;
  vence: string;
  invitado_por: string | null;
};

/** Un cuaderno en la pre-vista. */
export type ResumenCuaderno = {
  id: number;
  nombre: string;
  icono: string | null;
  permiso: Permiso;
  tipo?: TipoCuaderno;
  personas: { nombre: string; usuario_id: string }[];
  ultimo_cambio: string | null;
};

/** Invitación que alguien recibió (se ve en la pre-vista si su correo coincide). */
export type InvitacionRecibida = {
  id: number;
  cuaderno: string;
  permiso: Exclude<Permiso, 'propietario'>;
  invitado_por: string | null;
  creado: string;
};

export type TipoActividad = 'movimiento' | 'presupuesto' | 'deuda' | 'meta' | 'lista' | 'plan' | 'ajustes' | 'miembros';

/** Un cambio hecho por alguien del hogar: "María registró un egreso de $45.000". */
export type Actividad = {
  id: number;
  fecha: string;
  usuario_id: string | null;
  nombre: string;
  tipo: TipoActividad;
  accion: string;
  detalle: string;
};

export type Estado = {
  config: Config;
  periodos: Periodo[];
  categorias: Categoria[];
  rubros: Rubro[];
  /** Clave `${rubroId}:${periodoId}` */
  valores: Record<string, Celda>;
  metas: Meta[];
  listas: Lista[];
  items: ItemLista[];
  movimientos: Movimiento[];
  /** Negocio: lo que vende el local (también los archivados, para poder restaurarlos) */
  productos: Producto[];
  miembros: Miembro[];
  /** usuario_id de quien tiene la sesión abierta (lo agrega la API) */
  yo?: string;
  /** Cuaderno de estos datos y el permiso de quien los ve (lo agrega la API) */
  cuaderno?: CuadernoActivo;
  /** Invitaciones pendientes del cuaderno (solo para propietarios) */
  invitaciones?: Invitacion[];
};

/** Datos para crear o editar un rubro, opcionalmente reemplazando sus valores mes a mes. */
export type DiasCobro = 'todos' | 'lun-vie' | 'lun-sab';
export const DIAS_COBRO: { valor: DiasCobro; etiqueta: string; corta: string }[] = [
  { valor: 'todos', etiqueta: 'Todos los días', corta: 'todos los días' },
  { valor: 'lun-vie', etiqueta: 'Lun a vie', corta: 'lun a vie' },
  { valor: 'lun-sab', etiqueta: 'Lun a sáb', corta: 'lun a sáb' },
];

export type DatosRubro = {
  categoria_id?: number;
  /** Al crear sin categoría: usa (o crea) la primera categoría de esta sección. */
  seccion?: Seccion;
  nombre?: string;
  saldo?: number | null;
  saldo_usd?: number | null;
  tasa?: number | null;
  cupo?: number | null;
  cupo_de?: number | null;
  dia_corte?: number | null;
  dia_pago?: number | null;
  por_dia?: number | null;
  dias_cobro?: DiasCobro | null;
  recurrente?: boolean;
  control?: ControlRubro | null;
  icono?: string | null;
  /** Valor por mes (AAAA-MM). Si viene, reemplaza todos los valores del rubro. */
  valores?: Record<string, number>;
  /** Meses que se calculan solos (saldo USD × TRM menos lo ya pagado). */
  autos?: string[];
};

export const claveCelda = (rubroId: number, periodoId: string) => `${rubroId}:${periodoId}`;

export const MEDIOS_PAGO = ['Débito / transferencia', 'Efectivo', 'Tarjeta de crédito'] as const;
export const ESTADOS_COMPRA: EstadoCompra[] = ['Pendiente', 'Comprado', 'Ajustar'];
export const CONTROLES = ['Fijo', 'Semi-fijo', 'Flexible'] as const;
export const OTROS_INGRESOS = 'Otros ingresos';
export const OTROS_GASTOS = 'Otros gastos';
export const NOMBRE_CATEGORIA_AHORRO = 'Ahorro y metas';

/* ---------- Negocio: productos, pedidos y carta ---------- */
export const NOMBRE_CATEGORIA_VENTAS = 'Ventas';
export const DESCRIPCION_VENTAS_DIA = 'Ventas del día';

export type Producto = {
  id: number;
  nombre: string;
  /** Pesos, entero */
  precio: number;
  /** "Bebidas", "Perros"; vacío = Otros */
  grupo: string;
  icono: string | null;
  /** Disponible para vender hoy */
  activo: boolean;
  /** Ya no se usa (no se borra si tiene ventas) */
  archivado: boolean;
  orden: number;
};

export type PedidoItem = {
  id: number;
  /** Nulo: ítem de valor libre, o el producto se borró */
  producto_id: number | null;
  /** Nombre y precio copiados al momento de vender */
  nombre: string;
  precio: number;
  cantidad: number;
  nota: string;
};

export type PedidoPago = {
  id: number;
  valor: number;
  medio: string;
  /** Día en que entró la plata (AAAA-MM-DD, hora de Colombia) */
  fecha: string;
  creado: string;
  creado_por: string | null;
};

export type Pedido = {
  id: number;
  /** Consecutivo del cuaderno, desde 1 */
  numero: number;
  /** Mesa o nombre del cliente */
  etiqueta: string;
  telefono: string;
  nota: string;
  descuento: number;
  cancelado: boolean;
  motivo_cancelacion: string;
  creado: string;
  /** Día en que se creó (AAAA-MM-DD, hora de Colombia) */
  dia: string;
  creado_por: string | null;
  editado: string | null;
  editado_por: string | null;
  items: PedidoItem[];
  pagos: PedidoPago[];
};

/** Lo que se envía para crear o editar un pedido. Un ítem con id ya existía; sin producto_id es de valor libre. */
export type DatosPedido = {
  etiqueta?: string;
  telefono?: string;
  nota?: string;
  descuento?: number;
  items: { id?: number; producto_id?: number | null; nombre?: string; precio?: number; cantidad: number; nota?: string }[];
};

/** Respuesta de GET /api/pedidos */
export type RespuestaPedidos = {
  pedidos: Pedido[];
  /** Hoy en hora de Colombia */
  hoy: string;
  /** Día consultado (hoy, o el que se pidió con ?dia=) */
  dia: string;
  /** Total cobrado ese día, de cualquier pedido */
  cobrado: number;
};

export type PaginaCarta = { id: number; url: string; ancho: number; alto: number; orden: number };
export type QrCarta = { id: number; nombre: string; codigo: string; creado: string; hoy: number; total: number };
/** Respuesta de GET /api/carta (gestión de la carta) */
export type GestionCarta = {
  carta: { slug: string; titulo: string; publicada: boolean; actualizado: string } | null;
  paginas: PaginaCarta[];
  qrs: QrCarta[];
};

/** Nombres cortos de los medios de pago en un negocio (se guardan con los nombres de MEDIOS_PAGO). */
export const MEDIOS_NEGOCIO: { valor: (typeof MEDIOS_PAGO)[number]; etiqueta: string }[] = [
  { valor: 'Efectivo', etiqueta: 'Efectivo' },
  { valor: 'Débito / transferencia', etiqueta: 'Transferencia' },
  { valor: 'Tarjeta de crédito', etiqueta: 'Tarjeta' },
];
export const etiquetaMedio = (medio: string) => MEDIOS_NEGOCIO.find(m => m.valor === medio)?.etiqueta ?? medio;
