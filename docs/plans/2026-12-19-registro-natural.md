# Plan · Registro en lenguaje natural + logos de comercios y suscripciones

**Objetivo:** registrar un movimiento escribiendo una frase como se habla ("compré 54345 en el Ara para
hogar", "me pagaron mi sueldo", "pagué mi suscripción de Spotify"). La app entiende el tipo, el monto,
el comercio, la categoría o ítem del presupuesto, la fecha y el medio de pago; arma sola la descripción
y muestra el logo del comercio en todas las listas.

## 1. Cómo funciona hoy

- `components/hoja-registro.tsx` (571 líneas) es un formulario: tipo (ingreso o egreso), valor,
  descripción, categoría, ítems del presupuesto (varios a la vez), medio, tarjeta, fecha y mes en que cuenta.
- `Movimiento` (`lib/tipos.ts`) guarda `descripcion`, `categoria`, `medio`, `tarjeta_id` y `rubro_id`,
  pero **no guarda el comercio**.
- Los íconos salen de `lib/iconos.ts`: son de lucide y se resuelven por el nombre (ya hay patrones para
  Netflix, Spotify o iCloud, pero dan un ícono genérico, como un televisor o una nota musical).
- Las pruebas corren con `node --test lib/**/*.test.mjs`.

## 2. Decisiones a confirmar

1. **Cómo se entiende la frase:** ✅ decidido: **sin IA**. Solo el intérprete propio con reglas y el
   catálogo de comercios. Es gratis, instantáneo y funciona sin conexión; lo que no entienda se corrige con
   un toque en la vista previa.
2. **Logos.**
   - (Recomendado) **Logos reales donde existan con licencia libre** (Simple Icons, CC0: Spotify,
     YouTube, Netflix, Apple/iCloud, Claude, ChatGPT, Google, Amazon, Uber, Rappi…) y, para los
     almacenes colombianos que no están (Ara, Éxito, Olímpica, D1…), un **monograma con su color**
     (una "A" blanca sobre el naranja de Ara). Los archivos se guardan en el repositorio, sin cargarlos
     de otros sitios.
   - Alternativa: solo monogramas de color para todos (más uniforme, cero dudas de marcas).
3. **Guardar el comercio.** (Recomendado) agregar una columna `comercio` (texto, opcional) a `movimientos`.
   Es una **migración en Supabase**: te la muestro antes de aplicarla. La alternativa de deducirlo
   cada vez de la descripción es frágil.
4. **Dictado por voz:** propuesta en la sección 5 bis (pendiente de aprobar).

## 3. Catálogo de comercios (`lib/comercios.ts`)

Cada comercio tiene: `id`, `nombre`, `alias` (expresión que lo reconoce: "ara", "tiendas ara"),
`tipo` (supermercado, suscripción, servicio…), `categoriaSugerida` (palabras para encontrar la
categoría del cuaderno, p. ej. "mercado|hogar"), `color` de marca, `logo` (SVG o monograma) y si
normalmente se cobra **en dólares** (Claude, ChatGPT).

| Grupo | Comercios iniciales |
|---|---|
| Supermercados | Éxito, Carulla, Olímpica, Ara, D1, Jumbo, Metro, Makro, PriceSmart, Surtimax, Super Inter, Colsubsidio, Cafam, Euro, Isimo |
| Tiendas | Alkosto, Ktronix, Falabella, Homecenter, Mercado Libre, Amazon, Temu, Shein, Zara, Arturo Calle, Koaj, Tennis |
| Droguerías | Cruz Verde, La Rebaja, Farmatodo, Pasteur, Colsubsidio Droguería |
| Domicilios y transporte | Rappi, DiDi, Uber, Cabify, InDrive, Picap, TransMilenio, Metro de Medellín |
| Combustible | Terpel, Primax, Texaco, Biomax, Mobil |
| Suscripciones | Netflix, YouTube Premium, Spotify, Disney+, Max, Prime Video, Apple (iCloud, Music, TV+), Google One, Claude, ChatGPT, Microsoft 365, Canva, Deezer, Paramount+, Crunchyroll, Xbox Game Pass, PlayStation Plus |
| Servicios | Claro, Movistar, Tigo, WOM, ETB, Enel, EPM, Vanti, Acueducto, Air-e |

El catálogo es una lista en código: agregar un comercio después es una línea.

## 4. Intérprete (`lib/interpretar.ts`, función pura y probada)

`interpretar(frase, estado, hoy) → { tipo, valor, comercio, categoria, rubroId, fecha, medio, tarjetaId,
descripcion, confianza, faltantes[] }`

| Pieza | Reglas (en español de Colombia) |
|---|---|
| Tipo | Egreso: compré, pagué, gasté, me cobraron, tanqueé, suscripción. Ingreso: me pagaron, recibí, me consignaron, me llegó, sueldo, prima, me devolvieron. Por defecto: egreso |
| Monto | `54345`, `54.345`, `$54.345`, `54 mil`, `54k`, `1,2 millones`, `1.2M`, `un millón`, `medio millón`; "20 dólares" o "USD 20" se convierten con la TRM del cuaderno |
| Comercio | Alias del catálogo ("en el Ara", "de Spotify") |
| Categoría e ítem | 1) "para hogar", "de mercado" → nombre de categoría o ítem más parecido; 2) **lo que usaron la última vez con ese comercio** en el cuaderno (aprende del historial); 3) la sugerida por el catálogo |
| Fecha | hoy (por defecto), ayer, antier, "el viernes", "el 15" |
| Medio y tarjeta | "en efectivo", "con débito", "con tarjeta", "con la Visa" → tarjeta del cuaderno por nombre |
| Sueldo sin monto | "me pagaron mi sueldo" → toma el valor del ítem de sueldo del presupuesto del mes |
| Descripción automática | "Compra en Ara", "Sueldo", "Suscripción Spotify", "Tanqueo en Terpel"; si no hay comercio, la frase limpia |

Pruebas (`lib/interpretar.test.mjs`) con los tres ejemplos que diste y al menos 30 frases más
(montos raros, dólares, fechas, frases sin monto, comercios desconocidos).

## 5. Rediseño de "Registrar movimiento"

1. **Arriba, una sola caja grande:** "¿Qué pasó?" con el teclado abierto, el micrófono si se aprueba el
   dictado y 3 ejemplos tocables debajo ("Compré 54.000 en el Ara", "Me pagaron el sueldo",
   "Pagué Spotify").
2. **Mientras se escribe, una vista previa en forma de tiquete** (el mismo estilo del recibo):
   - logo del comercio y la descripción armada;
   - el monto grande con signo y color (`+` verde, `−` rojo);
   - una fila de pastillas editables: tipo · categoría/ítem · fecha · medio/tarjeta · mes en que cuenta.
     Tocar una pastilla abre su selector (el mismo de hoy).
   - Lo que no se pudo entender queda como pastilla en ámbar ("Falta el monto"), con su ícono y texto.
3. **El botón "Guardar"** se activa cuando hay monto. Debajo se mantiene lo que ya existe: cuánto queda
   del ítem en el mes y en qué extracto entra la compra con tarjeta.
4. **"Llenar a mano"** abre el formulario actual (para varios ítems a la vez o casos raros). Editar un
   movimiento existente abre directo la vista previa con todo lleno.
5. En escritorio: la frase y la vista previa a la izquierda, y los detalles del ítem a la derecha
   (como la hoja ancha de hoy).

## 5 bis. Dictado por voz (sin IA propia ni costo)

**Cómo:** un botón de micrófono en la caja "¿Qué pasó?" que usa el reconocimiento de voz que ya trae el
navegador (Web Speech API, `SpeechRecognition` / `webkitSpeechRecognition`, idioma `es-CO`). No hay
llaves, servidor propio ni costo: el texto dictado cae en la caja y lo procesa **el mismo intérprete
de reglas**.

**Flujo:**
1. Tocar el micrófono → permiso del micrófono la primera vez → el botón late y dice "Escuchando…".
2. Mientras se habla, el texto aparece en vivo en la caja (resultados parciales) y la vista previa se
   actualiza.
3. Se detiene solo al hacer silencio o al tocar otra vez. **Nunca guarda solo:** hay que revisar y tocar
   "Guardar".
4. Errores con palabras: "No se dio permiso al micrófono", "No te escuché, intenta otra vez".

**Dónde funciona:** Chrome y Edge (Android, Windows, Mac) y Safari en iPhone. En Firefox, o si el
navegador no lo soporta, el botón no aparece y queda el **micrófono del teclado** del celular
(Gboard o el teclado de iPhone), que funciona igual sin código.

**Lo que hay que saber:** en Chrome, el navegador manda el audio a los servidores de Google para
convertirlo en texto, y en iPhone lo hace Apple. No es una IA nuestra ni se paga, pero el audio sí sale
del celular. Si eso no se quiere, se deja solo el micrófono del teclado (que hace lo mismo por dentro).
Una alternativa 100 % dentro del celular (un modelo de voz en el navegador) pesa entre 40 y 150 MB:
no vale la pena.

**Ajuste en el intérprete:** el dictado escribe a veces los números en palabras, así que el intérprete
también entiende "cincuenta y cuatro mil trescientos cuarenta y cinco", "dos millones", "veinte dólares".

**Archivos:** `components/ui/microfono.tsx` (botón, estados y permisos) y un hook `useDictado` que
devuelve `{ disponible, escuchando, texto, iniciar, detener, error }`.

## 6. Dónde se ven los logos

`FilaMovimiento`, la mini-tarjeta "Actividad" de Inicio, el recibo, la lista de Movimientos y el gráfico
por categoría (solo en el detalle). Nuevo componente `LogoComercio` (tile de 44 px y de 18 px): logo
sobre su color o monograma; si el movimiento no tiene comercio, sigue el ícono de la categoría como hoy.

## 7. Fases

1. **Catálogo y logos:** `lib/comercios.ts`, los SVG en `public/comercios/`, `LogoComercio` y su uso en
   las listas (se reconoce el comercio también en movimientos viejos por su descripción, sin migración).
2. **Intérprete y pruebas:** `lib/interpretar.ts` + `lib/interpretar.test.mjs`.
3. **Migración `comercio`** en `supabase/migrations/` + API `app/api/movimientos` + tipo
   `Movimiento`. **Se pide aprobación antes de aplicarla en producción.**
4. **Nueva hoja de registro:** modo natural con vista previa editable, el modo manual como respaldo y
   el modo de edición.
5. **Aprendizaje por historial** (comercio → categoría/ítem que usaron la última vez).
6. Dictado por voz (si se aprueba), con números en palabras en el intérprete.
7. **Guía `diseno-fin-tech`:** documentar `LogoComercio`, la hoja nueva y las reglas de los logos
   (nunca usar el color de marca para decir "entra" o "sale").
8. **Verificación:** `npm test`, `npm run build`, revisar a 390 px y en escritorio, en claro y oscuro,
   y probar 20 frases reales en el celular.
