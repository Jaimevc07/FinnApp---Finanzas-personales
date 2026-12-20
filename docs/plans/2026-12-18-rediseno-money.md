# Plan · Rediseño estilo "Money" (claro y oscuro)

Referencia: captura de la app "Money" (saldo total, 4 acciones en baldosas, tarjetas Earnings/Activity,
tarjeta metálica asomada y panel inferior con "bolsillos"). Se toma el **lenguaje visual**, no la marca:
textos, íconos y datos siguen siendo los de Finanzas Hogar.

## 1. Qué tiene la referencia y en qué se diferencia de lo actual

| Rasgo de la referencia | Hoy en la app | Cambio |
|---|---|---|
| Fondo **blanco** y tarjetas en **gris plano** sin sombra | Fondo gris cálido `#F4F3F0`, tarjetas blancas con `shadow-card` | Se invierte: `bg` blanco, `surface` gris claro, sin sombras |
| Monocromo: negro, grises y verde solo para "+" | Tono por pestaña, naranja secundario, auroras, grano, borde IA, degradados | Se retiran auroras, grano, `borde-ia`, `texto-ia`, `fab-gradiente`. El tono de la pestaña queda solo para foco/selección |
| Encabezado: avatar a la izquierda, **título centrado**, 2 íconos sueltos a la derecha | Título a la izquierda con subtítulo, botones circulares con fondo | `EncabezadoPantalla` con título centrado e íconos "fantasma" (44 px de zona táctil, sin fondo) |
| Héroe: etiqueta gris "Total Balance", **número enorme de peso medio**, decimales en superíndice, nota "Your assets are safe ⓘ" | `CifraHeroe` extrabold 60 px con `$` en degradado y referencia "/ $5,8 M" | Nuevo `SaldoHeroe`: peso 600, tracking muy cerrado, `$` y la cola pequeños arriba, nota gris con ícono ⓘ |
| 4 acciones en **baldosas cuadradas** grises (ícono arriba, texto abajo, dentro de la baldosa) | `AccionesHeroe` con 2 píldoras / `AccionCircular` | Nuevo `AccionBaldosa` en fila de 4 |
| 2 mini-tarjetas lado a lado: **Earnings** (2 filas etiqueta/valor) y **Activity** (lista con avatares) | `TarjetaDato` con número grande + barra | Nuevas `TarjetaResumen` (filas etiqueta/valor) y `TarjetaActividad` (3 movimientos mínimos) |
| **Tarjeta negra asomada** con pastilla "Get Metal Card" | `TarjetaFin` completa | `TarjetaFin` en modo "asomada": se ve la franja superior; al tocar se despliega |
| **Panel inferior** blanco con esquinas superiores redondeadas que tapa la tarjeta, con rejilla 2×N de "cuentas" (ícono + nombre, "↗ 6.00% APY" verde, monto grande) | Metas en lista con medidor | Nuevo `PanelInferior` + `TarjetaBolsillo` para metas (y en otras pestañas, categorías/listas) |

## 2. Decisiones a confirmar antes de empezar

1. **Color por pestaña**: (recomendado) mantener los tokens `accent*` pero usarlos solo en foco, selección y gráficos; todo lo demás monocromo. Alternativa: eliminar el tono por pestaña por completo.
2. **Superíndice del monto**: en COP no hay centavos. (Recomendado) `$` pequeño arriba y número completo; la cola de miles (`.000`) **no** se achica para no confundir. Alternativa: imitar la referencia achicando el último grupo.
3. **Fuente**: (recomendado) seguir con Manrope en peso 600 para el héroe. Alternativa: cambiar a Inter/Geist, más cercana a la referencia (afecta toda la app).
4. **Estética IA** (auroras, grano, borde que gira): (recomendado) retirarla; choca con la limpieza de la referencia.

## 3. Tokens nuevos (`app/globals.css`)

| Token | Claro | Oscuro | Nota |
|---|---|---|---|
| `bg` | `#FFFFFF` | `#000000` | Fondo de la app |
| `surface` | `#F4F4F5` | `#141416` | Baldosas y tarjetas (planas) |
| `surface-2` | `#EAEAEC` | `#1E1E21` | Inputs, pistas, hover |
| `panel` (nuevo) | `#FFFFFF` + hilo `line` | `#0B0B0C` + hilo `rgb(255 255 255 / .08)` | `PanelInferior` y hojas |
| `line` | `#E7E7EA` | `#26262A` | Hilos |
| `ink` / `ink-2` / `muted` | `#0A0A0B` / `#3A3A3F` / `#8A8A90`→ verificar ≥ 4,5:1 (probable `#6E6E75`) | `#F5F5F5` / `#D4D4D8` / `#9B9BA2` | |
| `pos-text` | `#16A34A`→ ajustar a ≥ 4,5:1 sobre `surface` | `#34D27A` | "+$2.37", "↗ 6 %" |
| `shadow-card` | `none` | `inset 0 0 0 1px rgb(255 255 255/.05)` | Sin sombras en claro |
| `shadow-panel` (nuevo) | `0 -1px 0 var(--line), 0 -20px 40px -30px rgb(0 0 0/.15)` | `0 -1px 0 var(--line)` | Borde superior del panel |
| Radios | baldosa 20 px, tarjeta 24 px, panel 32 px arriba, tarjeta negra 20 px | igual | |

También: `COLOR_BARRA.claro` en `lib/tema.ts`, `theme_color`/`background_color` en `app/manifest.ts` y `themeColor` + script `temaInicial` en `app/layout.tsx` pasan de `#f4f3f0` a `#ffffff`.

## 4. Componentes

**Nuevos** (en `components/ui/`):
- `saldo-heroe.tsx` → `SaldoHeroe { etiqueta, valor, nota, info? }`. Etiqueta 14 px `muted`; número `clamp(44px,14vw,64px)` peso 600 tracking −0.04em; `−` real y `neg-text` si es negativo; nota 13 px `muted` con `Info` 14 px que abre una explicación ("De dónde sale").
- `accion-baldosa.tsx` → `AccionBaldosa { icono, etiqueta, onClick|href }` y `FilaAcciones` (grid de 4, gap 8). Baldosa `bg-surface rounded-[20px] h-[76px]`, ícono 20 px arriba, etiqueta 13 px semibold abajo, `active:scale-[0.97]`.
- `tarjeta-resumen.tsx` → `TarjetaResumen { titulo, filas: {etiqueta, valor, tono?}[] }` (Earnings) y `TarjetaActividad { titulo, items }` (avatar/tile 20 px + nombre truncado + monto con signo).
- `panel-inferior.tsx` → `PanelInferior` sección con `rounded-t-[32px] bg-panel shadow-panel -mt-10 pt-5 px-4`, se extiende hasta el borde de la pantalla en móvil; en escritorio es una tarjeta normal.
- `tarjeta-bolsillo.tsx` → `TarjetaBolsillo { icono, nombre, detalle, tono, valor }` + variante punteada "+ Nueva".

**Modificados**:
- `estructura.tsx` · `EncabezadoPantalla`: prop `centrado` (título 17 px bold centrado, sin subtítulo); `Tarjeta` plana (`bg-surface`, sin sombra).
- `botones.tsx` · `BotonCircular` variante `fantasma` (sin fondo); `BotonPrimario` sigue negro/blanco (encaja con la referencia); `AccionCircular` se marca obsoleta.
- `tarjeta-fin.tsx`: prop `asomada` (alto ~96 px visible, pastilla "Ver el mes" arriba a la derecha como "Get Metal Card"); textura metálica sutil con degradado gris, sin logos.
- `heroe.tsx`: `CifraHeroe` y `EtiquetaHeroe` pasan a usar el estilo de `SaldoHeroe` (para no reescribir todas las pestañas de una vez); `TarjetaDato` plana sin grano ni resplandor; `ChipDato` sobre `surface`.
- `segmentado.tsx`, `hoja.tsx`, `campos.tsx`: fondos y bordes con los tokens nuevos (las hojas usan `panel`).
- `navegacion.tsx`: barra inferior monocroma (píldora `ink`, activo en blanco); botón de registrar negro sólido en claro / blanco en oscuro, sin degradado. Barra lateral de escritorio en `bg` con activo en `surface`.
- `shell.tsx`: quitar `<Aurora />`; `aurora.tsx` y utilidades `grano`, `borde-ia`, `texto-ia`, `fab-gradiente` se eliminan de `globals.css` cuando ya no tengan usos (`grep`).

## 5. Pantallas

### Inicio (`app/(app)/page.tsx`) — la que replica la referencia

Móvil, de arriba abajo:
1. Encabezado centrado: avatar con iniciales (cambia de cuaderno) · nombre del cuaderno · `?` (ayuda) y engranaje (ajustes). El tema claro/oscuro pasa a Ajustes o al menú del avatar.
2. `SelectorPeriodo` discreto debajo del encabezado (pastilla pequeña).
3. `SaldoHeroe`: "Les queda en Dic" / "Falta en Dic" · `$ 1.234.567` · "Gastaron el 62 % de lo que entró ⓘ".
4. `FilaAcciones`: **Ingreso** (`Plus`), **Gasto** (`Minus`), **Pagar** (deuda, `ArrowUpRight`), **Lista** (`ShoppingCart`). Solo lectura: Movimientos, Presupuesto, Metas, Listas.
5. Dos tarjetas: **Este mes** (Entró `+$`, Salió `−$`, Por gastar) y **Actividad** (3 últimos movimientos; toca → `/movimientos`).
6. `TarjetaFin` asomada con pastilla "Ver el mes".
7. `PanelInferior` "Bolsillos": metas como `TarjetaBolsillo` (ícono + nombre, "↗ 80 % de la meta" en `pos-text`, monto ahorrado) + tarjeta "+ Nueva meta". Debajo, "Fuera del plan" y "Presupuesto en $ 0" como avisos si aplican.

Escritorio (≥ 1024): columna izquierda 5/12 con héroe, acciones y las dos tarjetas; derecha 7/12 con la tarjeta negra completa y la rejilla de bolsillos (3 columnas) + movimientos del mes.

### Resto de pestañas (mismo patrón)
| Vista | Héroe | Acciones (baldosas) | Panel inferior |
|---|---|---|---|
| Movimientos | Sale en el mes | Ingreso, Gasto, Filtrar, Exportar | Lista agrupada por día (filas planas) + gráfico por categoría |
| Presupuesto | Por gastar | Rubro, Categoría, Copiar mes, Plan | Categorías como `TarjetaBolsillo` (gastado/tope) |
| Deudas y metas (`/plan`) | Deuda pendiente | Pagar, Nueva deuda, Nueva meta, Simular | Deudas y metas en bolsillos |
| Listas | Por comprar | Nueva lista, Agregar ítem… | Listas como bolsillos |
| Ajustes, Actividad, Cuadernos, Login, Carta pública, Cuaderno de negocio | Solo tokens y componentes modificados; sin rediseño estructural |

## 6. Fases de trabajo

1. **Tokens y tema** (globals, tema.ts, manifest, layout). Sin cambios de estructura: la app entera ya se ve plana y blanca/negra. Comprobar contraste con un script (texto `muted` y `pos-text` sobre `bg` y `surface`, ambos temas).
2. **Primitivas** nuevas y modificadas (sección 4), con una página temporal `/_muestra` que las enseñe en claro y oscuro.
3. **Inicio** completo (móvil y escritorio).
4. **Navegación y shell** (quitar aurora, barra inferior monocroma, botón registrar).
5. **Movimientos → Presupuesto → Deudas y metas → Listas**, una por commit.
6. **Barrido**: hojas, formularios, recibo, cuaderno de negocio, login, cuadernos; eliminar utilidades IA sin uso.
7. **Skill `diseno-fin-tech`**: actualizar `SKILL.md`, `references/tokens.css`, `references/componentes.md` y reemplazar `assets/referencia-tarjeta.png` por la nueva referencia, para que los próximos cambios sigan este estilo.
8. **Verificación**: `npm run lint` y `npm run build`; capturas a 390 px y 1280 px en claro y oscuro de cada pestaña; recorrido con teclado (foco visible) y `prefers-reduced-motion`; revisión en el celular con la PWA instalada (barra de estado blanca/negra).

No hay cambios de base de datos: no requiere migraciones en Supabase.

## 7. Lo que se conserva del sistema actual
- Un héroe por vista, verde/rojo solo para dinero, siempre con `+`/`−` e ícono.
- Montos desde `lib/formato.ts`, íconos desde `lib/iconos.ts`, gráficos SVG propios.
- Zonas táctiles ≥ 44 px, áreas seguras, `Hoja` en móvil / diálogo en escritorio.
