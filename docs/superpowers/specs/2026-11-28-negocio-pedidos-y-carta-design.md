# Cuaderno de negocio, pieza 1: productos, pedidos con pago y carta por QR

Fecha: 2026-11-28 · Estado: aprobado y construido (falta aplicar la migración y la verificación manual)

## Para qué

Locales pequeños (1 a 3 personas: comidas rápidas, cafeterías, tiendas) llevan hoy sus ventas en papel o de
memoria y no saben cómo va el negocio. Queremos que el dueño pueda, desde un celular o un computador:

1. tomar un pedido eligiendo productos y ver cuánto es,
2. marcar a mano si se pagó o no, y con qué,
3. mostrarle la carta al cliente con un QR,

y que cada venta cobrada quede como ingreso del negocio, para que después (piezas 2 y 3) el inventario baje solo
con recetas y las métricas digan cuánto vendió y cuánto le queda.

Esta es la primera de cuatro piezas. Cada una se puede usar al terminarla:

1. **Esta:** cuaderno tipo Negocio + productos + pedidos con pago + carta por QR.
2. Inventario de insumos con recetas.
3. Métricas (día, mes, trimestre, año; gastos fijos y variables; lo que queda).
4. Retiros del dueño, permiso "Vendedor", exportar a Excel.

## Metas, lo que no entra y lo que sería un fracaso

**Metas de esta pieza**
- Un cuaderno puede ser de tipo Hogar (lo de hoy) o Negocio. El de negocio tiene su propia navegación y su propio
  vocabulario: nada de "sueldo del 30" ni "sobra en el mes".
- Catálogo de productos del local: nombre, precio, grupo y si está disponible.
- Tomar un pedido en el celular en menos de 20 segundos: tocar productos, ver el total, guardar.
- Un pedido se guarda sin pagar y se cobra después, completo o por partes (abonos). El pago se marca a mano.
- Lo cobrado aparece en Movimientos como ingreso, agrupado por día y medio de pago ("Ventas del 28 nov ·
  Efectivo"); si se deshace un pago, ese ingreso baja.
- Subir la carta como imágenes o PDF, tener una página pública que la muestra y generar QR imprimibles que la abren.
- El celular y el computador ven los mismos pedidos con pocos segundos de diferencia.

**No entra en esta pieza**
- Código de barras, impresora térmica, cajón monedero ni ningún hardware.
- Vender sin internet. La app necesita conexión, como hoy.
- Que el cliente pida o pague desde el QR. La carta es solo para mirar.
- Carta armada desde el catálogo de productos (la carta es un archivo que sube el dueño).
- Opciones o adicionales estructurados por producto ("con queso +$2.000"). Se resuelve con una nota por ítem y con
  ítems de valor libre.
- Apertura y cierre de caja con arqueo.
- Inventario, recetas, métricas, permiso de vendedor, retiros del dueño, exportar (piezas 2 a 4).
- Factura electrónica. El recibo dice que no es una factura.

**Sería un fracaso si**
- tomar un pedido en el celular exige más pasos que anotarlo en papel;
- un cuaderno de hogar cambia de comportamiento por culpa de esto;
- la página pública de la carta deja ver cualquier otro dato del negocio;
- las ventas pasadas cambian de valor cuando se edita el precio de un producto.

## Lo que ya existe y condiciona el diseño

- Next.js (App Router) + Postgres en Supabase. El navegador **no** lee la base: todo pasa por rutas en `app/api/`,
  que abren una transacción, fijan el cuaderno con `set_config('app.cuaderno', …)` y cambian al rol `finanzas_app`.
  Cada tabla de datos tiene `cuaderno_id` (por defecto `app_cuaderno()`) y la política `solo_su_cuaderno`
  (ver `supabase/migrations/20261115020000_cuadernos.sql`).
- Las rutas usan `responder()` y `conCuaderno()` de `lib/servidor/http.ts`. `responder()` descarta lo que devuelve
  la acción y responde con **todo** el estado del cuaderno (`estadoCompleto`) o con `{ ok: true }`;
  `conCuaderno()` permite una respuesta propia pero no abre la transacción del cuaderno. Las rutas de pedidos
  necesitan un envoltorio nuevo que haga las dos cosas.
- El estado incluye **todos** los movimientos del cuaderno, sin filtro (`leerEstado` en `lib/servidor/repo.ts`).
  Se devuelve en cada cambio, se vuelve a pedir cada 30 s y se guarda en `localStorage`
  (`components/proveedor.tsx`). Por eso un negocio no puede crear un movimiento por cada pago.
- Permisos por cuaderno: `propietario`, `editor`, `lector` (`cuaderno_miembros.permiso`).
- `proxy.ts` exige sesión en todo salvo las rutas de `PUBLICAS` y `PUBLICAS_PREFIJO`, y a quien tiene sesión
  pero no ha elegido cuaderno lo manda a `/cuadernos` salvo en las rutas de `SIN_CUADERNO`.
- El servidor corre en UTC (Vercel, región `iad1`) y el cliente usa la fecha del dispositivo (`hoyISO` en
  `lib/formato.ts`). No hay manejo de zona horaria.
- `NEXT_PUBLIC_SITE_URL` ya existe (opcional) para los enlaces de los correos (`lib/servidor/correo.ts`).
- Ajustes ofrece hoy restablecer datos, importar y exportar una copia y cargar una plantilla de Excel; las tres
  primeras pueden borrar movimientos, categorías y meses.
- El editor de categorías vive dentro de la pantalla de Presupuesto.
- **Trabajo previo sin subir:** el asistente de creación (`components/nuevo-cuaderno.tsx`), el inicio "lienzo",
  el plan indefinido (`extenderPlanIndefinido`) y el aviso que se puede cerrar están solo en la copia de trabajo.
  Esta pieza se construye encima: ese trabajo se sube primero.
- Supabase Storage no se usa todavía. Hay un cliente con la clave secreta en `lib/supabase/servidor.ts`
  (hoy solo administra cuentas). Las funciones de Vercel no aceptan cuerpos de más de 4,5 MB.
- El cliente refresca el estado cada 30 s y al volver a la pestaña.
- Un movimiento tiene `fecha` y `mes` (mes del presupuesto en que cuenta); los que caen en un mes que no está en
  `periodos` no se cuentan. Existe el plan indefinido (`config.plan_indefinido = '1'`), que agrega meses solo.
- Diseño: seguir la skill `diseno-fin-tech` (cabecera con `components/ui/heroe.tsx`, tono por pestaña, `Hoja`,
  recibo tipo tiquete en `components/recibo.tsx`).
- Las migraciones se aplican a mano (SQL Editor de Supabase o MCP), una vez.

## Formas de construirlo que se consideraron

1. **Un tipo de cuaderno "Negocio" dentro de esta app, con tablas propias** (elegida). Reusa cuentas, cuadernos,
   permisos, invitaciones, Movimientos y el sistema de diseño. El negocio agrega productos, pedidos, pagos y carta.
2. **Una app aparte para negocios.** Más aislada, pero duplica inicio de sesión, diseño y despliegue, y el dueño
   tendría dos apps para su plata. Descartada.
3. **Guardar todo en lo que ya hay** (productos como ítems del presupuesto, ventas como movimientos sueltos).
   Lo más rápido, pero un movimiento no guarda qué se vendió: sin eso no hay recetas ni métricas por producto.
   Descartada.

La elección la hizo quien diseña (el dueño del proyecto dejó el "cómo" en sus manos) y él la aceptó al pedir implementar.

## Diseño

### 1. Tipo de cuaderno

- Columna nueva `cuadernos.tipo text not null default 'hogar' check (tipo in ('hogar','negocio'))`. No se puede
  cambiar después de crear.
- `CuadernoActual`, `CuadernoActivo` y `ResumenCuaderno` llevan `tipo`.
- **Asistente de creación** (`components/nuevo-cuaderno.tsx`): un primer paso nuevo, "¿Para qué es?", con dos
  tarjetas: Hogar y Negocio. Con Hogar siguen los pasos de hoy. Con Negocio siguen solo nombre e ícono y luego
  "Todo listo": no se pregunta cómo empieza ni los meses.
- **Un cuaderno de negocio nace así:** sin ítems, con plan indefinido desde el mes en curso, y con estas categorías
  (para registrar gastos en Movimientos y para las métricas de la pieza 3):
  - Ingresos: "Ventas".
  - Gastos, control Fijo: "Arriendo", "Servicios", "Sueldos".
  - Gastos, control Flexible: "Insumos", "Otros gastos".
- **Navegación de un negocio** (`components/navegacion.tsx`): Pedidos (`/`), Productos (`/productos`),
  Movimientos (`/movimientos`), Carta (`/carta`) y Ajustes. En el celular: esas cuatro en la barra flotante y el
  botón + crea un pedido nuevo. Presupuesto, Deudas y metas y Listas no aparecen en un negocio; si alguien entra
  por la dirección, se le lleva a `/`.
- **Tono por pestaña** (`lib/tono.ts`): depende también del tipo. En negocio: Pedidos violeta, Productos turquesa,
  Movimientos azul, Carta rosa.
- En "Tus cuadernos" el bloque de un negocio dice "Negocio" junto a "Tuyo" o "Compartido".
- En un negocio, la pantalla de Movimientos muestra solo el historial y el registro de gastos e ingresos; el bloque
  "Cómo va el mes" (gastado frente a presupuesto) y el de "si siguen el plan" no se muestran.
- **Ajustes en un negocio:** no se muestran Restablecer datos, Importar copia, Exportar copia ni la plantilla de
  Excel, y las rutas `/api/restablecer`, `/api/importar` y `/api/plantilla` rechazan un cuaderno de negocio
  (dejarían pedidos apuntando a datos borrados, y la copia no incluiría los pedidos). Exportar llega en la pieza 4.
- **Categorías en un negocio:** como Presupuesto no aparece, Ajustes tiene una tarjeta "Categorías de gastos e
  ingresos" con lo mínimo: ver la lista, agregar una (nombre, si es ingreso o gasto y si es fija o variable),
  renombrar, cambiar fija/variable y borrar las que no tienen movimientos. Usa las rutas `/api/categorias` que
  ya existen. "Ventas" no se puede renombrar ni borrar.
- **Zona horaria:** los días del negocio se cuentan en hora de Colombia. Una constante `America/Bogota` en el
  servidor define dónde empieza y termina "hoy" para los pedidos, los pagos, las ventas del día y los escaneos.
  La hora de corte configurable de la pieza 3 se apoyará en esto.

### 2. Productos

Tabla `productos`: `id`, `cuaderno_id`, `nombre`, `precio` (pesos, entero ≥ 0), `grupo` (texto libre: "Bebidas",
"Perros"; vacío = "Otros"), `icono` (clave del catálogo de `lib/iconos.ts`, nulo = automático por el nombre),
`activo` (se puede vender hoy), `archivado` (ya no se usa; no se borra si tiene ventas), `orden`, `creado`.

Pantalla `/productos`:
- Cabecera con cuántos productos hay y el botón "Nuevo producto".
- Lista agrupada por `grupo`. Cada fila: ícono con el color del grupo, nombre, precio y un interruptor
  "Disponible". Tocar la fila abre una `Hoja` para editar (nombre, precio con `EntradaDinero`, grupo con
  sugerencias de los grupos que ya existen, ícono con `SelectorIcono`) y archivar.
- Vacío: explica para qué sirve y ofrece crear el primero.

Los productos viajan dentro del estado del cuaderno (son pocos y cambian poco): `Estado.productos`.

### 3. Pedidos y pagos

Tablas:
- `pedidos`: `id`, `cuaderno_id`, `numero` (consecutivo por cuaderno, empieza en 1), `etiqueta` (mesa o nombre
  del cliente; opcional), `telefono` (opcional), `nota`, `descuento` (pesos, entero ≥ 0), `cancelado` (con
  `motivo_cancelacion`), `creado`, `creado_por`, `editado`, `editado_por`.
- `pedido_items`: `id`, `pedido_id`, `producto_id` (nulo en un ítem libre o si el producto se borró), `nombre`
  y `precio` **copiados al momento de vender**, `cantidad` (entero ≥ 1), `nota`, `orden`.
- `pedido_pagos`: `id`, `pedido_id`, `valor`, `medio` (los de `MEDIOS_PAGO`), `fecha` (día, en hora de
  Colombia), `creado`, `creado_por`.
- `movimientos.ventas_dia` (nuevo, booleano, por defecto falso): marca los ingresos que resumen las ventas de
  un día. Único por cuaderno, `fecha` y `medio` cuando es verdadero.

Reglas:
- Total del pedido = suma de `precio × cantidad` − `descuento`, nunca menos de 0. Pagado = suma de sus pagos.
  Por cobrar = total − pagado. El estado se deriva, no se guarda: **por cobrar** (falta plata), **pagado**
  (no falta) o **cancelado**.
- **Las ventas llegan a Movimientos agrupadas por día y medio de pago**, no una por pago (con unos 100 pagos al
  día, un movimiento por pago haría crecer el estado del cuaderno hasta romperlo en pocos meses). Por cada día y
  medio con pagos hay un solo movimiento de ingreso: categoría "Ventas", descripción "Ventas del día", ese
  `medio`, `fecha` del día, `mes` = el mes de esa fecha, `ventas_dia` verdadero y `valor` = la suma de los pagos
  de ese día con ese medio. Registrar o deshacer un pago recalcula ese movimiento en la misma transacción; si la
  suma queda en 0, se borra.
- Un movimiento de ventas del día no se edita ni se borra desde Movimientos: su recibo muestra cuántos pagos
  suma y ofrece "Ver pedidos de ese día".
- Un pedido con pagos no se cancela ni se le quitan ítems hasta dejar el total por debajo de lo pagado; primero
  se deshacen los pagos. Cancelar pide un motivo. Los cancelados no cuentan en nada y no se borran.
- La categoría "Ventas" está protegida (ver Categorías en un negocio); si aun así faltara, se crea al registrar un pago.
- Editar o archivar un producto no toca los pedidos ya hechos (por eso se copian nombre y precio).

Los pedidos **no** viajan en el estado del cuaderno (crecen sin límite). Rutas propias:
- `GET /api/pedidos?desde=AAAA-MM-DD&hasta=AAAA-MM-DD` (días en hora de Colombia) devuelve los pedidos creados
  en ese rango **más** todos los que están por cobrar, cada uno con sus ítems y pagos.
- `POST /api/pedidos`, `PATCH /api/pedidos/[id]`, `POST /api/pedidos/[id]/pagos`,
  `DELETE /api/pedidos/[id]/pagos/[pago]`, `POST /api/pedidos/[id]/cancelar`.
- Permiso mínimo para cambiar: `editor`. Todas rechazan un cuaderno que no sea de negocio.
- Usan un envoltorio nuevo en `lib/servidor/http.ts` que valida sesión, cuaderno y permiso, corre la acción
  dentro del cuaderno (como `responder()`) y responde con lo que la acción devuelve. Las que registran o
  deshacen pagos responden con el pedido **y** el estado del cuaderno (cambian los movimientos); las demás,
  solo con el pedido.

Pantalla Pedidos (`/` en un negocio):
- Cabecera (`heroe.tsx`): etiqueta "Vendido hoy", el total cobrado hoy en grande, pastillas "N pedidos" y
  "$X por cobrar", y el botón "Nuevo pedido".
- Dos listas con `Segmentado`: **Por cobrar** (todos, de cualquier día, los más viejos arriba) y **Hoy**
  (los de hoy, pagados o no, los más nuevos arriba). Cada fila: "#12 · Mesa 3", resumen de ítems
  ("2 perros, 1 gaseosa"), el total y una insignia (Por cobrar en ámbar con lo que falta, Pagado en verde,
  Cancelado en gris).
- Se consulta al entrar, al volver a la pestaña y **cada 5 segundos mientras la pantalla está visible**.

Tomar un pedido (pantalla completa, como el asistente de cuadernos; en el computador, dos columnas):
- Arriba: campo opcional "Mesa o nombre".
- Productos disponibles agrupados por `grupo`, en botones grandes (ícono, nombre, precio). Tocar suma uno; al
  tener cantidad, el botón muestra el contador con − y +. Un buscador filtra por nombre.
- "Otro valor": agrega un ítem libre con descripción y precio.
- Mantener presionado (o un botón de nota) en un ítem agregado permite escribirle una nota ("sin cebolla").
- Abajo, fija: una barra con la cantidad de ítems y el **total**, y dos botones: "Guardar sin cobrar" y "Cobrar".
- En el computador: productos a la izquierda y el pedido (ítems, descuento, total y botones) a la derecha.

Cobrar (una `Hoja`):
- Muestra lo que falta por cobrar. Campo de valor (por defecto, lo que falta; se puede bajar para un abono).
- Medio de pago con los íconos que ya usa la hoja de registrar.
- Si el medio es efectivo: campo opcional "Recibido" que muestra el cambio. No se guarda.
- "Marcar como pagado" registra el pago.

Ver un pedido (al tocarlo en la lista): el recibo tipo tiquete de `components/recibo.tsx`, extendido para
pedidos: encabezado del local, "#12 · Mesa 3", los ítems con cantidad y valor, descuento, total, los pagos
con su medio y fecha, lo que falta y la leyenda "No es una factura". Abajo: Cobrar (si falta), Editar pedido,
Deshacer pago (por cada pago) y Cancelar pedido.

### 4. Carta por QR

Tablas:
- `cartas`: una por cuaderno. `cuaderno_id`, `slug` (único en toda la app, minúsculas, números y guiones),
  `titulo`, `publicada`, `actualizado`.
- `carta_paginas`: `id`, `cuaderno_id`, `ruta` (dentro del bucket), `ancho`, `alto`, `orden`.
- `carta_qrs`: `id`, `cuaderno_id`, `nombre` ("Mesas", "Mostrador", "Instagram"), `codigo` (corto, único), `creado`.
- `carta_escaneos`: `qr_id`, `dia`, `cantidad` (una fila por QR y día).

Archivos: bucket público `cartas` en Supabase Storage. Ruta `{cuaderno_id}/{uuid}.jpg`. La carta siempre se
guarda como **imágenes** (una por página), para que se vea bien deslizando en el celular:
- Si se sube una imagen (JPG, PNG, WebP), el navegador la reduce a 1600 px de ancho como máximo y la pasa a JPG.
- Si se sube un PDF, el navegador convierte cada página en una imagen (con pdf.js, cargado solo en esa pantalla)
  y sube las imágenes. Tope: 20 páginas.
- La subida va directo del navegador al almacenamiento con una URL firmada que entrega
  `POST /api/carta/subidas` (valida permiso `editor` y que el cuaderno sea de negocio). Después,
  `POST /api/carta/paginas` registra las páginas. Reemplazar la carta borra las páginas y los archivos anteriores.

Pantalla `/carta` (gestión):
- Sin carta: explica qué es y ofrece "Subir carta (imágenes o PDF)".
- Con carta: vista previa de las páginas (reordenar, quitar, agregar), el enlace público con botón de copiar,
  el interruptor "Publicada", y editar el `slug` (se propone uno desde el nombre del cuaderno; avisa si está ocupado).
- **Códigos QR:** lista de QR con su nombre y cuántas veces se escaneó (hoy y en total). Botón "Nuevo QR".
  Cada QR se descarga en PNG y se imprime desde una hoja lista (nombre del local, el QR grande y "Escanea para
  ver la carta"). Se generan en el navegador con la librería `qrcode`.
- **Dirección dentro del QR:** un QR impreso es permanente, así que siempre lleva la dirección definitiva de la
  app: `NEXT_PUBLIC_SITE_URL` si está definida y, si no, la dirección actual. La dirección de producción hoy es
  `https://finn-app-finanzas-personales.vercel.app` (hay que definirla en esa variable en Vercel). Si la dirección desde la que se
  genera no es la definitiva (una vista previa de Vercel o `localhost`), la pantalla lo avisa antes de descargar.
- Aviso fijo: si cambia el `slug`, los QR ya impresos siguen sirviendo.

Lado público (sin sesión). En `proxy.ts`, los prefijos `/q/` y `/carta/` (con la barra final, para que la
pantalla de gestión `/carta` siga protegida) van en `PUBLICAS_PREFIJO` **y** en `SIN_CUADERNO`:
- `GET /q/[codigo]`: suma un escaneo al QR de hoy y redirige a `/carta/[slug]`. Por eso un QR impreso sigue
  sirviendo aunque cambie el `slug`.
- `GET /carta/[slug]`: página con el título del local y las imágenes de la carta, una debajo de otra, a todo el
  ancho. Si la carta no existe o no está publicada: "Esta carta no está disponible". No enlaza a nada más de la
  app ni muestra navegación.
- Estas dos rutas leen con el usuario del servidor (fuera de `enCuaderno`) y solo consultan `cartas`,
  `carta_paginas`, `carta_qrs` y `carta_escaneos`.

Nota: `/carta` es la pantalla de gestión (con sesión) y `/carta/[slug]` la pública. Si chocan en el enrutado,
la gestión pasa a `/mi-carta`; queda a criterio de quien construye.

### 5. Base de datos y permisos

- Una migración nueva en `supabase/migrations/` con: `cuadernos.tipo`, las tablas nuevas, `movimientos.ventas_dia`,
  índices, y para cada tabla nueva `cuaderno_id` con su valor por defecto, permisos al rol `finanzas_app` y la
  política `solo_su_cuaderno`, igual que las tablas actuales. El bucket `cartas` (público) se crea en la misma migración.
- El consecutivo `pedidos.numero` se calcula dentro de la transacción, con candado por cuaderno, para que dos
  pedidos creados a la vez no repitan número.
- `README.md`: agregar la migración a los pasos de instalación.

### 6. Pruebas

El proyecto no tiene pruebas automáticas hoy. Para esta pieza:
- Pruebas de las funciones de cálculo puras (total, pagado, por cobrar, estado de un pedido, ventas del día por
  medio) con el corredor de pruebas de Node (`node --test`), sin agregar dependencias. Para que funcione: esas
  funciones viven en un módulo sin importaciones en tiempo de ejecución (Node no resuelve el alias `@/` ni las
  rutas sin extensión), y las pruebas van en archivos `.test.mjs` que lo importan con su extensión `.ts`, fuera
  de la revisión de tipos. El script de pruebas pasa `--experimental-strip-types` (hace falta en Node 22.13, que
  `engines` permite).
- Verificación manual con una lista escrita en el plan: crear un negocio, crear productos, tomar un pedido en el
  celular y verlo en el computador, cobrar por partes, deshacer un pago, cancelar, subir carta en imagen y en PDF,
  abrir la carta sin sesión y por QR, y comprobar que un cuaderno de hogar no cambió.

## Decisiones de quien diseña (no las pidió el dueño; puede cambiarlas)

- Consultar los pedidos cada 5 s en vez de una conexión en vivo: la app no lee la base desde el navegador, y con
  1 a 3 personas y 2 dispositivos la consulta periódica alcanza y no agrega infraestructura.
- Los pedidos van por rutas propias y no dentro del estado del cuaderno.
- Las ventas entran a Movimientos como un ingreso por día y medio de pago, no uno por pago. Los abonos cuentan
  en el día en que entró la plata.
- En un negocio, Ajustes no ofrece restablecer, importar, exportar ni la plantilla de Excel.
- Ajustes de un negocio tiene un editor mínimo de categorías; "Ventas" está protegida.
- Los días se cuentan en hora de Colombia.
- Los QR llevan la dirección definitiva de la app (`NEXT_PUBLIC_SITE_URL`).
- Sin adicionales estructurados: nota por ítem e ítems de valor libre.
- Un negocio nace con plan indefinido y cinco categorías fijas; no usa Presupuesto, Deudas y metas ni Listas.
- La carta se guarda siempre como imágenes; el PDF se convierte en el navegador.
- El escaneo se cuenta en una ruta corta `/q/[codigo]` que redirige.
- El tipo de cuaderno no se puede cambiar después de crearlo.

## Lo que queda a criterio de quien construye

- Nombres exactos de archivos, componentes y funciones; cómo partir `components/` para las pantallas nuevas.
- Detalles visuales dentro de la skill `diseno-fin-tech` (colores de los grupos, animaciones, textos de ayuda).
- La forma exacta de las respuestas de las rutas de pedidos.
- Cómo implementar el candado del consecutivo.
- Si `/carta` (gestión) y `/carta/[slug]` (pública) conviven o la gestión se mueve a `/mi-carta`.

## Ya decidido para las piezas siguientes (no se construye ahora)

Se anota para no perderlo y para que esta pieza no lo estorbe.

**Inventario con recetas (pieza 2)**
- Al vender un producto, el inventario baja solo según su receta.
- Tres formas de consumo, a elegir por insumo: **exacto** por receta (pan, salchicha, gaseosa); **por
  rendimiento** ("1 tarro de salsa rinde unos 40 perros": cada venta descuenta una fracción); **por uso** (no va
  en recetas: se marca "abrí uno" y la app aprende cada cuánto se gasta: gas, aceite, desechables).
- Conteo físico opcional que corrige las existencias, registra la merma y propone ajustar el rendimiento.
- Cada insumo tiene unidad de compra y unidad de uso con su conversión, mínimo, proveedor, "te alcanza para N
  días" y fecha sugerida de recompra. Lista de compras por proveedor.
- Por eso `pedido_items` guarda `producto_id` y la cantidad: la pieza 2 descuenta desde ahí.

**Métricas (pieza 3)**
- Ventas por día, mes, trimestre y año, por **fecha real** (no por mes del presupuesto).
- Gastos fijos = movimientos de categorías con control Fijo; variables = el resto.
- "Lo que queda" por caja: ventas cobradas − compras − gastos. El margen por producto sale de las recetas.
- Lo consumido por receta y rendimiento entra al costo del producto; lo de uso entra como gasto variable general.
- Hora de corte del día configurable (por defecto, medianoche), para locales que cierran de madrugada.
- Escaneos de la carta por QR.

**Después (pieza 4)**
- "Retiro del dueño": sale del negocio sin contar como gasto y puede entrar como ingreso al cuaderno del hogar.
- Permiso "Vendedor": toma pedidos y marca pagos, sin ver métricas, inventario ni gastos.
- Exportar ventas y gastos a Excel.
