---
name: diseno-fin-tech
description: Sistema de diseño fintech de la app "FinnApp" (antes Finanzas Hogar; Next.js + Tailwind v4). Estilo billetera: fondo blanco (negro en oscuro), tarjetas grises con sombra mínima, con un color de acción por pestaña solo para selección (violeta, azul, turquesa, fucsia, rosa) y paleta variada de categorías, más verde para ingresos y rojo para egresos. Componentes inspirados en apps bancarias móviles (monto protagonista en peso medio, 4 baldosas de acción, mini-tarjetas de resumen, tarjeta metálica asomada, panel inferior de bolsillos). Úsala SIEMPRE que crees o modifiques cualquier pantalla, componente, estilo, gráfico, ícono, formulario, color o texto visible de esta app, aunque el pedido no diga "diseño" (por ejemplo "agrega una vista de ahorros", "mejora el formulario de gastos", "haz que se vea mejor en el celular", "agrega un gráfico", "cambia el color").
---

# Diseño fin-tech · FinnApp

La app debe sentirse como una app bancaria moderna: calmada, con mucho aire, un solo
número protagonista por pantalla y el color reservado para lo que significa algo.
La referencia visual es [assets/referencia-billetera.png](assets/referencia-billetera.png)
(app de billetera "Money"). Ábrela si vas a diseñar algo nuevo: de ahí salen la jerarquía
(encabezado centrado → etiqueta gris → número enorme → nota ⓘ → 4 baldosas → 2 mini-tarjetas →
tarjeta metálica asomada → panel inferior con bolsillos), los radios y el ritmo vertical.
Se toma el lenguaje visual, nunca la marca: textos, íconos y datos son de FinnApp.
La propuesta aprobada está en `docs/plans/propuesta-rediseno.html`.

Los valores exactos de color, sombra y radio están en
[references/tokens.css](references/tokens.css) y ya viven en `app/globals.css`.
Las recetas de cada componente están en
[references/componentes.md](references/componentes.md). Léelo antes de crear un
componente que no exista todavía en `components/ui/`.

## Principios (y por qué)

1. **Un héroe por pantalla.** Cada vista abre con un número grande (caja acumulada,
   total por comprar, deuda pendiente). El usuario abre la app para saber "¿cómo vamos?"
   y ese número debe responderlo sin leer nada más. Los demás números son secundarios
   y más pequeños.
2. **Neutros por defecto y el color con intención.** La base es negro,
   gris y blanco. El tono de la pestaña marca lo accionable o lo seleccionado (botón principal,
   pestaña activa, mes elegido en un gráfico). El verde y el rojo **solo** significan
   dinero que entra o que sale, o un estado bueno o malo. Si usas el tono de acción como
   decoración o verde para "bonito", el usuario deja de poder leer el significado.
3. **El signo y el ícono, nunca solo el color.** El verde y el rojo no se distinguen
   con daltonismo deuteranope (validado: ΔE 3,9). Todo monto de ingreso lleva `+` y
   flecha hacia abajo/entrada; todo egreso lleva `−` (signo menos real, U+2212) y
   flecha de salida. Los estados llevan ícono y palabra ("Liquidada", "Excedido").
4. **Plano, sin sombras.** Fondo blanco (`bg`; negro en oscuro), tarjetas y baldosas en
   gris (`surface`) con radio 20–24 px y la sombra mínima `shadow-card` (un hilo casi
   invisible y un difuso corto; en oscuro, un hilo claro de 1 px) para que no se pierdan en el blanco. El panel inferior y las hojas van en `panel` (blanco / casi negro) con
   `shadow-panel`. Los bordes son hilos de 1 px en `line`, solo cuando hacen falta.
5. **Mobile first, escritorio aprovechado.** Se diseña primero a 390 px de ancho.
   En escritorio la misma información se reorganiza en columnas (barra lateral +
   contenido en rejilla), no se estira.
6. **Tocable.** Toda zona interactiva mide al menos 44 × 44 px. Los botones
   circulares de acción miden 56 px.

## Paleta (resumen)

| Token | Claro | Oscuro | Uso |
|---|---|---|---|
| `bg` | `#FFFFFF` | `#000000` | Fondo de la app |
| `surface` | `#F4F4F5` | `#141416` | Tarjetas, baldosas, bolsillos (planos) |
| `surface-2` | `#E9E9EC` | `#1F1F22` | Inputs, hover, pistas de barras |
| `panel` | `#FFFFFF` | `#0B0B0C` | Panel inferior y hojas (`shadow-panel`) |
| `line` | `#E7E7EA` | `#26262A` | Hilos divisorios |
| `ink` | `#0A0A0B` | `#F5F5F5` | Texto principal, botón negro, botón de registrar |
| `ink-2` | `#3A3A3F` | `#D4D4D6` | Texto secundario fuerte |
| `muted` | `#6B6B72` | `#9B9AA1` | Etiquetas, ayudas (≥ 4,5:1 sobre `bg` y `surface`) |
| `accent` / `accent-strong` / `accent-soft` / `accent-fill` / `accent-ink` | según la pestaña | según la pestaña | Color de acción y selección. **No hay naranja**: cada pestaña tiene su tono (ver abajo) |
| `pos` / `pos-text` / `pos-soft` | `#0E9F4E` / `#0B7A3B` / `#E3F6EA` | `#2BC46B` / `#34D27A` / `#0F2A1A` | Ingresos, metas cumplidas |
| `neg` / `neg-text` / `neg-soft` | `#DC2F34` / `#C4262B` / `#FDE8E8` | `#FF5C61` / `#FF6B70` / `#2E1213` | Egresos, excesos, deudas |
| `warn` / `warn-text` / `warn-soft` | `#E5A100` / `#8A5A00` / `#FFF4D6` | `#F5B82E` / `#F5B82E` / `#2B220C` | Advertencias ("cerca del tope") |

### Un color por pestaña (`lib/tono.ts`)

`data-tono` en `<html>` cambia los cinco tokens `accent*` según la ruta: Inicio **violeta**, Movimientos **azul**,
Presupuesto **turquesa**, Deudas y metas **fucsia**, Listas **rosa** (lo demás, violeta). Los tokens están
registrados con `@property`, así que al cambiar de pestaña toda la interfaz pasa suave de un tono al otro.
Nunca escribas un color de acción fijo: usa siempre `accent*` (o `color-mix(in srgb, var(--accent) …)` para halos).

### Sin estética IA

Las auroras, el grano, el borde que gira (`borde-ia`), el texto en degradado (`texto-ia`) y el
botón en degradado (`fab-gradiente`) **se retiraron**: chocan con la limpieza del estilo billetera.
No los vuelvas a poner. El naranja `sec*` sigue existiendo solo para las tapas de los cuadernos
(`tapa-color`) y la hoja de registrar. Lo único "brillante" es la tarjeta metálica (`.metal`).

### Emojis de iPhone en vez de íconos (desde 2027-01-01)

Todo lo que el usuario crea o registra (categorías, rubros, metas, listas, deudas, eventos, productos, cuadernos y
comercios) se muestra con **emoji de iPhone** (`EmojiApple` en `components/ui/emoji.tsx`: imagen de
emoji-datasource-apple por CDN y, si no carga, el emoji del sistema). Los resolvedores de `lib/iconos.ts`
(`iconoCategoria`, `iconoRubro`, `iconoMeta`, `iconoLista`, `iconoDe`, `resolverIcono`) devuelven un componente
con forma de ícono de lucide que pinta el emoji, así que se usan igual (`<Icono className="size-5" />`). Se guarda
la clave del catálogo o el emoji que el usuario escribió (validado con `lib/icono-valido.ts`); si no hay, se sugiere
por el nombre (`EMOJI_POR_NOMBRE` + `PATRONES`). `SelectorIcono` muestra el catálogo en emoji y un campo «Escribe
uno». El emoji elegido para un rubro gana sobre el del comercio. `LogoComercio` ya no pinta logos: pinta el emoji
del comercio (`POR_ID`, o el de su grupo) sobre `surface-2`. Los íconos de lucide quedan solo para la interfaz
(botones, navegación, flechas de entra/sale, estados).

### Paleta de categorías (`lib/colores.ts`)

Ocho tonos (`violeta`, `azul`, `turquesa`, `fucsia`, `ambar`, `indigo`, `rosa`, `cielo`) con `--cat-<tono>-soft`
(fondo) y `--cat-<tono>-text` (ícono, ≥ 4,5:1 sobre su fondo en ambos temas). El tile del ícono de una
categoría lleva `data-cat={colorCategoria(nombre, estado.categorias)}`; cuando está elegido se quita y manda
el tono de la pestaña (`accent-soft` + `ring-accent`). `TarjetaDato` y `BarraDato` aceptan `color` para dar
variedad a la rejilla de tarjetas. **El verde y el rojo no están en la paleta**: siguen siendo solo entra/sale.

Reglas de contraste:
- El texto de acción va en `accent-strong`. `accent` es para barras, puntos e indicadores, no para texto pequeño.
- Los rellenos de acción usan `bg-accent-fill` con texto `accent-ink` (blanco en claro, casi negro en oscuro: ≥ 4,5:1 en todos los tonos).
- La navegación activa va neutra: en la barra flotante (negra), píldora blanca con texto negro; en la lateral, `bg-ink text-on-ink`. Igual el `Segmentado`. Sin color ni degradado en la navegación. Lo que se elige en un formulario o lista se marca con `bg-accent-soft` + `ring-accent`. El botón de registrar es `bg-ink text-on-ink` (negro en claro, blanco en oscuro).
- Los montos en verde o rojo usan `pos-text` / `neg-text`. `pos` y `neg` son para puntos, barras e íconos.

## Tipografía

- Fuente única: **Geist** (desde 2027-01-01, antes Manrope; cargada con `next/font/google` en `app/layout.tsx`,
  variable `--font-geist` → `--font-sans`). Nada de serif ni fuentes "display" decorativas: los números grandes también
  van en Geist. Comparación en `docs/plans/propuestas-tipografia.html`.
- Escala: héroe 42–60 px **semibold** (peso 600, `tracking-[-0.045em]`, `$` al 42 % alineado arriba) (`text-4xl`/`text-[44px]`, `tracking-tight`); título de
  pantalla 22 px bold (26 px en escritorio); título de tarjeta 16 px bold; cuerpo 14 px; etiquetas
  12–13 px `muted`; micro 11 px.
- Números: en columnas y tablas usa `tabular-nums` para que alineen. En el héroe y en
  las cifras grandes sueltas **no** (los dígitos tabulares se ven flojos en tamaño grande).
- Símbolo de moneda del héroe: mismo color, ~60 % del tamaño y alineado arriba.
  Así el número manda y el `$` acompaña (como el `₺` de la referencia).
- Sentence case en todo ("Caja acumulada", no "CAJA ACUMULADA"). Las mayúsculas con
  tracking solo para micro-etiquetas sobre la tarjeta oscura.

## Dinero

- Usa siempre los helpers de `lib/formato.ts`: `cop(v)` → `$ 7.765.770`,
  `copCorto(v)` → `$9,75 M` / `$750 mil`, `conSigno(v, tipo)` → `+$ 120.000` / `−$ 45.000`.
  No formatees a mano con `toLocaleString` en los componentes: así todo el sistema
  muestra el dinero igual.
- Pesos colombianos sin decimales. USD con 2 decimales solo donde se hable de dólares.
- Negativos: signo menos real (`−`) y color `neg-text`. Nunca paréntesis.
- **Palabras de la casa, no de contador.** El hogar no habla de "flujo neto" ni de "caja
  acumulada". Usa: "Sobra (o falta) en el mes" para ingresos − egresos, "En la cuenta al
  cierre de…" para lo acumulado, "Entra" / "Sale", "Se cubre con el sueldo del 30 Oct" para
  el cobro a mes vencido. Si un número puede confundirse, agrégale una línea que diga de dónde
  sale ("Lo que sobra cada mes, sumado hasta Nov 2026, si se cumple el plan").

## Forma y espacio

- Radios: baldosas, mini-tarjetas y bolsillos 20 px (`rounded-[20px]`), tarjeta 24 px (`rounded-3xl`), panel inferior 32 px arriba, tarjeta metálica 20 px,
  inputs 18 px y 52 px de alto, botones en píldora (`rounded-full`, 52 px de alto), pastillas y
  botones circulares `rounded-full` (44 px en el encabezado), tiles de ícono 14 px.
- Espaciado en múltiplos de 4. Padding de tarjeta 20 px en móvil y 24 px en escritorio.
  Separación entre bloques 16–24 px.
- `shadow-card` es una sombra mínima (hilo + difuso corto; en oscuro, hilo claro): úsala en toda tarjeta,
  baldosa y bolsillo. La tarjeta metálica y la barra flotante llevan `shadow-fin`; el panel inferior
  `shadow-panel`. No apiles sombras ni uses sombras de color.
- Contenido móvil: columna de máx. 480 px centrada con márgenes de 16 px. Escritorio
  (≥ 1024 px): barra lateral de 248 px + contenido de máx. 1200 px en rejilla de 12.

## Componentes del sistema

Todos viven en `components/ui/`. Reutilízalos antes de crear uno nuevo. Detalle y
código en [references/componentes.md](references/componentes.md).

| Componente | Cuándo |
|---|---|
| `EncabezadoPantalla` | Arriba de cada vista. En las pestañas principales va `centrado`: avatar o botón a la izquierda, título centrado de 17 px (sin subtítulo) y 1–2 `BotonCircular fantasma` a la derecha. En vistas secundarias, el modo normal con subtítulo |
| `BotonCircular` | 44 px. `fantasma`: solo el ícono (22 px) sin fondo, para el encabezado centrado |
| `AccionCircular` | Obsoleto: para acciones rápidas usa `AccionesHeroe` + `BotonHeroe` (baldosas) |
| `ChipSelector` | Pastilla centrada que abre un selector (mes, hogar) con insignia suave |
| `MontoHeroe` | El número protagonista con etiqueta encima (vistas secundarias) |
| Cabecera de pestaña (`components/ui/heroe.tsx`) | Arriba de cada pestaña principal, alineada a la izquierda y en este orden: `SelectorPeriodo`, `EtiquetaHeroe` (texto gris, sin tile), `CifraHeroe` (número de 42–60 px peso 600 con la referencia en gris: "/ $5,8 M"), `NotaHeroe` (nota gris con ⓘ que despliega de dónde sale el número), `FilaChips` de `ChipDato` opcional, `AccionesHeroe` con 2–4 `BotonHeroe` (baldosas grises de 76 px: ícono arriba, etiqueta abajo) y debajo `TarjetaDato` (grises planas) o mini-tarjetas |
| Resumen de Inicio (`components/resumen-saldo.tsx`, `ResumenInicio`) | Desde 2027-01-01 **no hay carrusel** (el usuario lo quitó): bajo el encabezado (avatar + "Hola, …" + cuaderno ›, y calendario, tema y ajustes `fantasma`) va el mes en `SelectorPeriodo pastilla` y, **sin tarjeta, sobre el fondo de la app** (el usuario quitó el fondo negro): "Les queda en enero" (o "Falta en…" en rojo), monto 42–56 px, sin barra de progreso y debajo solo «Entró +…» y «Salió −…». Sin puntos, sin "Saldo · 1 de 4" ni píldoras de acción (registrar está en el + de la barra) |
| Tablero billetera (`components/ui/baldosas.tsx`) | `PanelInferior` (blanco con esquinas superiores de 32 px que se monta 48 px sobre la tarjeta metálica; en escritorio es una columna sin fondo), `RejillaBolsillos` + `TarjetaBolsillo` (ícono en círculo, nombre, detalle "↗ 80 % de la meta" en `pos-text`, monto con `MontoChico`) y `BolsilloNuevo` (punteado con "+") |
| Fijos del mes (`components/fijos-inicio.tsx`) | En Inicio, dentro del `PanelInferior`, **estilo Ajustes de iPhone** (propuesta A de `docs/plans/propuestas-lista-iphone.html`): cabecera de grupo en mayúsculas grises 12 px con flecha, cantidad y total a la derecha (**Salen cada mes** / **Entran cada mes**), lista `surface` de radio 16 px sin sombra y filas de una línea de 52 px: emoji suelto de 22 px (sin círculo), nombre 15 px medio, monto con signo en `muted` y chevron tenue. El separador es un hilo de 0,5 px (`surface-3`) que **empieza donde empieza el texto**, no bajo el emoji. Del más caro al más barato, 5 visibles y "Ver N más" pequeño debajo. Tocar una fila abre el registro lleno con lo que falta del rubro. Sin categoría en la fila, pero sí el estado antes del monto (12 px, ícono + palabra): «✓ Pagado» / «✓ Llegó» en `pos-text` (y el monto más tenue), «• Vencido» / «• Sin pagar» en `neg-text`, «• Hoy» / «• En 2 días» (hasta 3) en `warn-text`; si falta más, nada. Entra lo recurrente con valor en el mes que no es flexible ni de categoría semi-fija (salvo que el rubro diga «Fijo»); nunca celdas auto de deudas en USD. Usa este mismo patrón para nuevas listas agrupadas |
| Ojito (ocultar valores) | Botón sutil de 44 px (ícono 18 px en `muted`) justo al final del monto de `ResumenInicio`, no en el encabezado (el usuario lo pidió así), con `Eye`/`EyeOff` (`alternarOculto` del proveedor, se recuerda en `fh-oculto`). Con los valores ocultos, `cop`, `copCorto`, `conSigno`, `delta` y `cifra` devuelven "$ ••••". En héroes y cifras grandes usa `cifra(v)`; `numero(v)` queda solo para campos de texto |
| `TarjetaFin` | Ya no va en Inicio (el usuario la quitó el 2027-01-01; allí el panel de Fijos del mes va sin montarse, `montado={false}`). Tarjeta metálica (`.metal`): mes, "Sobran +$1,28 M · se cubre con el sueldo del…" y la pastilla blanca "Ver el mes", que despliega Entró/Salió, por gastar y fuera del plan. Nunca imites logos de redes de pago (Mastercard, Visa) ni la marca de la referencia |
| Marca FinnApp (`components/ui/marca.tsx`) | `Logotipo` (cuadro + "Finn**App**"; `forma="vertical"` y `lema` para inicio de sesión), `Marca` (la F con moneda en su cuadro `bg-ink text-on-ink`, tamaños `xs` 16, `sm` 32, `md` 40, `lg` 64, `circulo` 44), `Palabra` ("Finn" en tinta y "App" en `muted`, ambos 800) y `Simbolo` (la F sola). Siempre negro o blanco: nunca el tono de la pestaña ni color en la moneda. No va en las pestañas principales del celular (compite con la tarjeta negra). Reglas en `docs/branding/logotipo-finnapp.pdf` |
| `Medidor` | Progreso simple de 8 px (metas, deudas, compras) |
| `Insignia` | Etiqueta pequeña de estado o categoría ("Fijo", "Liquidada", "Cobro 30 Nov") |
| `Vacio` / `Esqueleto` | Estado vacío con acción / carga con la forma del contenido |
| `Campo`, `Entrada`, `Selector`, `EntradaDinero` | Formularios; `EntradaDinero` pone separadores de miles al escribir |
| `BotonPrimario` | Negro (`ink`) con texto blanco, como el botón de Apple Wallet. Una acción principal por vista |
| `BotonAcento` | `accent-fill` con texto `accent-ink` (blanco en claro). Para confirmar en hojas y formularios |
| `PastillaSuave` | Acción secundaria con ícono sobre `accent-soft` (como "Edit limit") |
| `BarraDividida` | Progreso gastado/disponible: segmento `ink` + resto `accent`/`pos` claro, con leyenda de puntos |
| `Tarjeta` | Contenedor blanco estándar con título opcional y acción a la derecha |
| `Estadistica` | Etiqueta + valor + delta opcional, para rejillas de KPIs |
| `FilaMovimiento` | Ítem de lista: tile de ícono, título, subtítulo, monto con signo y color |
| `Segmentado` | Pestañas en píldoras (fondo `surface-2`, activa en negro con texto blanco) |
| `Hoja` | Hoja inferior en móvil y diálogo centrado en escritorio, para formularios |
| `NavegacionInferior` | Barra flotante móvil: píldora negra con 4 destinos (el activo en píldora blanca con texto negro, ícono y nombre) y, al lado, el botón circular `bg-ink` para registrar. Al cambiar de pestaña la píldora se encoge en la anterior y crece en la nueva (300 ms); se marca al tocar, sin esperar la ruta |
| `FilaMeta` (`components/metas.tsx`) | Meta con su ícono, insignia del modo (y "Proyección" si la fecha cae después del plan), medidor y estado ("Se cumple" / "Faltan… sube $X/mes") |
| `SelectorIcono` (`components/ui/selector-icono.tsx`) | En toda hoja que crea algo con identidad (meta, categoría, lista, deuda, evento): muestra el ícono actual y despliega el catálogo agrupado de `lib/iconos.ts`. Nulo = automático según el nombre |
| `Interruptor` (`components/ui/interruptor.tsx`) | Sí / no con zona táctil de 44 px (producto disponible, carta publicada). Encendido va en `accent-fill`; siempre con su etiqueta al lado |
| Cuaderno de negocio (`components/negocio/`) | Mismas piezas que el hogar: cabecera con `heroe.tsx` (el número es lo vendido hoy), listas con `Segmentado`, pedido como tiquete (`.ticket`, igual que el recibo) y toma de pedido a pantalla completa (`dialog.asistente`). Estado de un pedido: `InsigniaPedido` (ámbar "Por cobrar", verde "Pagado", gris "Cancelado", siempre con ícono y palabra). Vocabulario de local: "pedido", "por cobrar", "vendido hoy"; nada de "sueldo" ni "presupuesto" |
| `LogoComercio` (`components/ui/logo-comercio.tsx`) | Logo del comercio o suscripción de un movimiento (catálogo en `lib/comercios.ts`): el logo libre de Simple Icons (CC0, `lib/logos-marcas.ts`) en blanco sobre su color de marca, o un monograma ("A" de Ara) si no hay logo libre. Tamaños `xs` 18 px (mini-tarjetas), `sm` 28, `md` 44 (filas, reemplaza el tile del ícono) y `lg` 56 (recibo y vista previa). El color de marca **solo identifica**: lo que entra o sale lo dicen el signo y el verde/rojo del monto. Nunca uses el logo de una marca como decoración |
| Registro en lenguaje natural (`components/registro-natural.tsx`) | Un registro nuevo empieza por `CajaFrase` (detrás del texto se colorea lo entendido con `marcasFrase`: monto `neg-soft`/`pos-soft`, comercio `warn-soft`, categoría `accent-soft`, medio `surface-3`, fecha cielo; leyenda solo con los colores presentes), luego **Para hoy** (`ParaHoy`: pagos que vencen o vencieron y sueldos que llegan, con «Pagar» / «Ya llegó» de un toque y Deshacer) y los ejemplos. Antes era `CajaFrase` ("¿Qué pasó? Escríbelo como lo dirías", 17 px, con `BotonMicrofono` de dictado y ejemplos tocables) y debajo `VistaPrevia`: tarjeta con logo, descripción armada, monto con signo y pastillas (tipo, categoría, fecha, medio) que llevan a su campo. Lo que no se entendió va en ámbar con ícono y palabra ("Falta el monto"). En el celular los campos se ven con "Ajustar detalles"; en escritorio, siempre. Editar abre directo el formulario. Sin IA: `lib/interpretar.ts` (reglas + catálogo + historial) |
| Recordatorio y calendario de pagos (`components/pagos.tsx`, `lib/pagos.ts`) | `AvisoPagos` va en Inicio debajo del resumen como **franja de una línea** (propuesta B de `docs/plans/propuestas-aviso-pagos.html`): píldora `surface` de 52 px con punto rojo (algo venció) o ámbar (se acerca) con halo suave, frase con palabras («**1 pago vencido** y 2 por venir · −$940 mil», «**Internet** vence en 2 días»), hasta 3 emojis de los pagos superpuestos y una X de 44 px para cerrarla (vuelve si cambia lo pendiente). Tocarla abre el calendario. `BotonCalendarioPagos` en el encabezado lleva un punto `neg` si hay pendientes. `HojaCalendarioPagos`: mes con días de 48 px, puntos por estado (siempre acompañados del texto en la lista) y la lista con logo o ícono, "Día 5 · Vence en 2 días" y la campana para silenciar en este dispositivo. Tocar un pago pendiente abre el registro ya lleno |
| Notificaciones (`components/notificaciones.tsx`, en Ajustes) | `Tarjeta` con el estado del dispositivo dicho con palabras (instalar en iPhone, bloqueadas, sin soporte), `BotonPrimario` "Activar notificaciones" y, activas, una fila por tipo con `Interruptor` (título + una línea de cuándo llega), más `PastillaSuave` "Probar" y "Desactivar aquí". Los textos de los avisos (`lib/avisos.ts`) siguen las palabras de la casa: "Mañana vence el arriendo", "Hoy debería llegar el sueldo", "Se pasaron en Mercado", montos con `lib/formato.ts` |
| Agenda de la categoría (Presupuesto, `agruparAgenda` + `ResumenAgenda` + `TileAgenda`) | Cada tarjeta de categoría abre con 3 cajas (Presupuesto · Pagado/Recibido · Falta) y luego grupos con título en micro-mayúsculas y su total: **Vencidos / Esta semana / Más adelante** (fijos por día de pago, en el mes en curso), Por pagar o Sin fecha, **Pagados** y **Flexibles** aparte. Cada grupo es una lista `bg-panel` redondeada; cada rubro lleva a la izquierda un tile de 40 px con su día (rojo si venció, ámbar hoy), ✓ si está pagado o el % gastado si es flexible, y el monto del mes como texto que se toca para editar (`ValorMes compacto`). En ingresos: Atrasados, Por recibir, Recibidos, Diarios |
| Historial de movimientos (`components/historial.tsx`) | Sin tarjeta alrededor: buscador en píldora `surface` de 48 px (sin tildes: descripción, categoría, ítem, comercio, medio, tarjeta, persona) y una fila deslizable de pastillas: **Todos / Entra / Sale**, un separador y los filtros rápidos (**Con tarjeta · $total**, que reemplaza el aviso rojo de tarjeta, categorías más usadas y personas); la elegida en `ink`. Días con micro-título en mayúsculas y su total con signo; cada día es una lista `surface` de 22 px. `FilaHistorial` (exportada): logo redondo de 42 px o el ícono en un círculo `bg-panel` (sin color de categoría) con la inicial de quien registró, "Ítem · Medio" (ícono solo si es tarjeta), monto en `ink` con `−` si sale y en `pos-text` con `+` si entra, y "se paga en ene" si fue con tarjeta; el total del día va en gris; con `conFecha` antepone el día (Inicio). En Inicio, "Últimos movimientos" muestra los 5 últimos con esta fila y "Ver los N en Movimientos" |
| Movimientos (`app/(app)/movimientos/page.tsx`) | Propuesta 1 · Extracto: `SelectorPeriodo`, tarjeta `.zona-oscura` (Balance real · N movimientos, monto 38–48 px, barra de lo que salió frente a lo que entró, Entró / Salió frente al plan y, separado por un hilo, "Al cierre, si siguen el plan: les quedan…" + falta por recibir / por gastar), `ComoVaElMes plegadoPorDefecto` (plegado muestra un anillo de 40 px) y el historial. Sin botones de registrar en hogar (está el + de la barra); en negocio, píldoras Gasto / Otro ingreso. Escritorio: resumen fijo a la izquierda (5 columnas) y el historial a la derecha (7) |
| Cómo va el mes (`components/como-va-mes.tsx`) | Tarjeta plegable (botón de título + chevron en círculo; plegada queda una línea "64 % gastado · quedan $4,1 M · −$88 mil de más" y el dispositivo lo recuerda). Abierta: medidor con anillo de 96 px (% gastado, rojo si hay algo de más), "Les quedan del plan" + "$X/día" en el mes en curso, tres cajas Gastado · Presupuesto · De más y la lista de categorías con barra negra / ámbar (≥ 85 %) / roja (se pasó); cada una se despliega debajo con su detalle |
| Asistente paso a paso (Agregar rubro) | Hoja con barra de progreso (un segmento por paso, en `ink` los hechos), título grande del paso (22 px), contenido que entra de lado (`paso-entra-der`) y pie con ‹ atrás + «Siguiente» / «Agregar rubro». Pasos: ¿Qué es? (nombre + ideas según la categoría, con logo) → ¿Cuánto? (`TecladoMonto`: monto grande y teclado propio) → ¿Cuándo? (tarjetas grandes para Fijo/Flexible y frecuencia, meses, días 1–31 en rejilla) → Revisa y listo. Úsalo para crear cosas con varias decisiones |
| Pre-vista de cuadernos (`components/cuadernos.tsx`) | Encabezado con `Logotipo` + tema + avatar; "Hola, …" y «Nuevo» en píldora negra (en escritorio, solo la fila punteada). El último cuaderno abierto en `TarjetaContinuar` (`.zona-oscura`: micro "Seguir donde ibas", nombre 28–36 px, de quién es · cuándo cambió, caras y pastilla blanca «Continuar»); las invitaciones como aviso con sobre en `warn-soft` y Rechazar/Aceptar; los demás en listas `surface` agrupadas **Hogar / Negocios** (micro-título con su número) con `FilaCuaderno` de 64 px; al final "Nuevo cuaderno" punteado y "Cerrar sesión" como enlace. Escritorio: tarjeta e invitaciones a la izquierda, listas a la derecha. Sin tapas de color |
| Ajustes (`app/(app)/ajustes/page.tsx`) | Encabezado centrado + estado de conexión, `PerfilCuenta` (avatar de 72 px, nombre, correo y «Editar perfil», que despliega nombre/contraseña/cerrar sesión), pastillas fijas **Cuenta · Cuaderno · App · Datos** que bajan a su grupo (se marcan solas con el scroll; en escritorio, menú de secciones a la izquierda) y grupos `surface` de `FilaAjuste`: tile de 34 px, título, `detalle` siempre visible, `ayuda` solo abierta, valor actual a la derecha ("2", "Activas", "Sistema") y chevron que gira. Una fila abierta a la vez y su contenido en una caja `bg-panel`; en escritorio todas abiertas. Las tarjetas se reutilizan con `Tarjeta plana`. Lo delicado (Restablecer) va en rojo y al final |
| `SelectorMeses` (`components/ui/selector-meses.tsx`) | Elegir varios meses del plan (rubros de solo algunos meses), agrupados por año, en botones de 44 px |

## Colecciones que el usuario hace crecer

Deudas, metas, listas, productos, categorías y rubros se pueden agregar sin límite. Sigue
siempre el mismo patrón, para que agregar algo se sienta igual en todas las vistas:
- **Agregar**: `PastillaSuave icono={Plus}` en la `accion` de la tarjeta que contiene la colección
  (o `BotonPrimario` en el héroe cuando es la acción principal de la vista). Al final de una
  rejilla o lista larga, una tarjeta punteada `border-2 border-dashed border-line` con "+".
- **Editar o borrar**: botón `Ellipsis` de 40 px en la fila; abre una `Hoja` con el formulario y,
  en el pie, la papelera (`BotonSecundario` con `text-neg-text`) + `BotonAcento` para guardar.
  Borrar siempre pide confirmación y dice qué más se borra ("y sus 4 rubros").
- **Vista previa en el formulario**: cuando el formulario calcula algo (plan de pagos, aporte de
  una meta), muestra el resultado en una caja `rounded-2xl p-4`: `bg-pos-soft` + ícono de check
  si cierra, `bg-warn-soft` + triángulo si no, con la corrección sugerida y un botón "Usar".
- **Colección vacía**: `Vacio` con una frase que explica para qué sirve y la acción de crear.
- En filas de tarjetas, la insignia de estado va **debajo** del nombre, no a la derecha: en
  390 px el nombre necesita todo el ancho.
- **Ícono propio**: lo que el usuario crea lleva `SelectorIcono` justo debajo del nombre. Para
  mostrarlo usa siempre los resolvedores de `lib/iconos.ts` (`iconoCategoria`, `iconoMeta`,
  `iconoLista`, `iconoRubro`, `iconoDe(nombre, categorias)`), nunca un ícono fijo: así el que
  eligió el usuario aparece igual en el presupuesto, los movimientos y el inicio. El ícono va en
  un tile `surface-2`/`ink-2` (o `accent-soft` en metas); la opción elegida del catálogo se marca
  con `accent-soft` + `ring-2 ring-accent` (tono de la pestaña = selección).
- **Solo algunos meses**: un rubro que no se repite (prima, bono, pago anual) solo se muestra en
  los meses con valor; los demás se agrupan en un enlace "N de otros meses" al pie de la tarjeta,
  y la fila lleva el detalle "Solo en Nov 2026 · Ene 2027" con `CalendarDays`.
- Los montos usan espacio duro entre `$` y el número (lo pone `lib/formato.ts`): no armes
  montos a mano con un espacio normal o se parten en dos líneas.

## Gráficos

Se dibujan a mano en SVG, sin librerías (ver `components/graficos/`).
- **Una serie, un color.** Las columnas van en `surface-2`/`muted` y el mes
  seleccionado o el valor destacado en `accent`. Los valores negativos crecen hacia
  abajo desde la misma línea base. Ningún arcoíris.
- Columnas de máx. 24 px, extremo de dato redondeado 4 px y base recta. Grilla de
  1 px en `line`, sólida. Un solo eje.
- **Partes de un todo con más de 4 categorías → barras horizontales ordenadas**, no
  donut. Cada fila lleva nombre, valor y porcentaje en texto (el texto nunca va del
  color de la barra).
- Todo gráfico tiene tooltip al pasar el mouse o tocar, y un resumen accesible
  (`aria-label` o tabla oculta) con los valores.
- Etiquetas selectivas: el valor del mes seleccionado y el extremo. No un número en
  cada barra.

## Movimiento y estados

- Transiciones de 150–200 ms (`ease-out`) en color, opacidad y `transform`. Hoja
  inferior: entra desde abajo en 220 ms. Respeta `prefers-reduced-motion`.
- Presionado: `active:scale-[0.97]` en botones circulares y primarios.
- Foco visible siempre: `focus-visible:ring-2 ring-accent ring-offset-2 ring-offset-bg`.
- Estados vacíos: ícono suave en tile `surface-2`, una frase que dice qué hacer y el
  botón para hacerlo. Nunca una tabla vacía sin explicación.
- Carga: esqueletos `bg-surface-2 animate-pulse` con la forma del contenido, no spinners.

## PWA y móvil

- Respeta las áreas seguras: `pb-[env(safe-area-inset-bottom)]` en la barra inferior y
  `pt-[env(safe-area-inset-top)]` en el encabezado cuando la app corre instalada.
- `theme-color`: `#F4F3F0` en claro y `#000000` en oscuro (lo sincroniza `lib/tema.ts`, también con el tema elegido a mano), igual al fondo, para que la
  barra de estado se funda con la app.
- Inputs de dinero con `inputMode="numeric"` para abrir el teclado numérico.
- Sin hover-only: todo lo que aparece al pasar el mouse también aparece al tocar.

## Lista de revisión antes de terminar

- [ ] ¿La vista tiene exactamente un número héroe?
- [ ] ¿Las tarjetas son grises (`surface`) con `shadow-card` y sin otras sombras, y nada de auroras, grano ni degradados?
- [ ] ¿El tono de la pestaña solo marca acción o selección? ¿Las categorías usan `data-cat`? ¿El verde y el rojo solo dinero o estado?
- [ ] ¿Cada monto con color también lleva signo o ícono?
- [ ] ¿El dinero sale de `lib/formato.ts`?
- [ ] ¿Se ve bien a 390 px y a 1280 px? ¿Sin scroll horizontal en móvil?
- [ ] ¿Funciona en modo oscuro sin colores fijos (solo tokens)?
- [ ] ¿Las zonas táctiles miden al menos 44 px y el foco es visible?
