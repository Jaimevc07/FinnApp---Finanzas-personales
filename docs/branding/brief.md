# Brief de marca · FinnApp

Punto de partida para hacer el branding completo en un chat nuevo. Todo lo de aquí ya está decidido; lo demás se propone.

## Lo decidido
- **Nombre:** FinnApp. En el logotipo, "Finn" va en negrita y "App" en un peso o tono más suave.
- **Lema:** "Finanzas personales y negocios".
- **Símbolo:** "F con moneda". Es una F de barras redondeadas y el punto de la derecha es una moneda alineada con el pie de la F.
  - Archivos: `logo-finnapp.svg` (64×64, `currentColor`) y `logo-finnapp-icono.svg` (ícono de app 512×512, F blanca sobre `#0A0A0B`).
  - Se eligió entre las propuestas de `docs/plans/propuestas-logo.html` y `propuestas-logo-f.html` (variante 1).
- **Estilo visual de la app:** billetera en blanco y negro (ver la skill `.claude/skills/diseno-fin-tech/SKILL.md`).
  - Fondo blanco (negro en modo oscuro), tarjetas grises planas con sombra mínima y una tarjeta negra protagonista.
  - Sin colores decorativos ni degradados. El verde y el rojo solo significan dinero que entra o sale.
  - Hay un color de acción por pestaña, solo para lo seleccionado.
  - Tipografía: Manrope. Montos grandes en peso 600 con el `$` pequeño arriba.
- **Para quién:** hogares (pareja o familia que comparte un cuaderno de gastos) y pequeños negocios (pedidos, carta por QR). Colombia, pesos colombianos, español de Colombia.
- **Tono:** cercano y en palabras de la casa, no de contador: "Les queda", "Entra / Sale", "Se paga el día 5", "Ya lo pagué".
- **Logotipo (punto 1, elegido el 2026-12-20):** propuesta 1 "Bloque" de `propuestas-logotipo.html`. La F siempre va en su cuadro negro (= ícono de la app) y al lado "Finn" en Manrope 800 negro + "App" en el mismo peso en gris. Versiones, colores, zona de protección (x = diámetro de la moneda), tamaños mínimos, casos de uso y notas en `logotipo-finnapp.pdf` (fuente: `logotipo-finnapp.html`). Ya aplicado en el código: `components/ui/marca.tsx` (`Simbolo`, `Marca`, `Palabra`, `Logotipo`), íconos (`lib/icono.tsx`), metadata, manifiesto, textos y correos.
- **Lo que no se hace:** imitar logos de franquicias (Visa, Mastercard) ni de la referencia de diseño; usar logos de terceros como decoración.

## Lo que falta (alcance del branding)
1. ✅ **Logotipo y versiones** (hecho, ver arriba): horizontal y vertical, solo símbolo y solo texto; versiones en negro, blanco y sobre foto; zona de protección y tamaño mínimo; usos incorrectos.
2. **Paleta de marca:** el negro y blanco base, los grises, y si se suma un acento propio de FinnApp para marketing (la app no lo usa como decoración).
3. **Tipografía de marca:** confirmar Manrope o proponer una pareja para títulos y texto.
4. **Voz y tono:** principios, frases de ejemplo para la app, las notificaciones, el correo y las redes.
5. **Aplicaciones en la app** (después se implementan en el código):
   - nombre "FinnApp" en la barra lateral, el título, el inicio de sesión, el recibo y los correos de Supabase (`supabase/plantillas-correo/`);
   - ícono PWA (192, 512, maskable), favicon y apple-touch-icon;
   - pantalla de carga e imagen para compartir (Open Graph).
6. **Piezas de marketing:** tienda de apps o página de inicio, publicaciones para redes, tarjeta de presentación, presentación corta.
7. **Manual de marca** en un HTML de una página (`docs/branding/manual.html`), con todo lo anterior.

## Dónde vive el logo hoy en el código (a reemplazar)
- `components/ui/marca.tsx` (tres barras), usado en la barra lateral y el recibo.
- `app/icon.tsx`, `app/apple-icon.tsx`, `app/pwa/[tamano]` (íconos generados) y `app/manifest.ts` (nombre "Finanzas Hogar").
- Los textos "Finanzas Hogar" en `components/navegacion.tsx`, `components/recibo.tsx`, `app/layout.tsx` (metadata) y la pantalla de inicio de sesión.

## Cómo trabaja el dueño
- Escribe en español y quiere respuestas en español.
- Antes de implementar algo visual, quiere **3 a 5 propuestas en HTML** para elegir (en `docs/plans/` o `docs/branding/`).
- Pide subir a `main` cuando lo aprueba (producción en Vercel).

## Mensaje para empezar el chat nuevo
> Vamos a hacer el branding completo de mi app FinnApp ("Finanzas personales y negocios"). Lee `docs/branding/brief.md`: ahí está lo decidido (nombre, lema, logo "F con moneda" en `docs/branding/logo-finnapp.svg` y el estilo blanco y negro de la app) y lo que falta. Empieza por el punto 1 (logotipo y versiones) con 3 propuestas en HTML, y luego seguimos punto por punto hasta el manual de marca. Al final aplicamos la marca en la app.
