// Ícono de FinnApp para ImageResponse: la F con moneda en blanco sobre el cuadro negro
// (igual a docs/branding/logo-finnapp-icono.svg).
import { ImageResponse } from 'next/og';

/**
 * @param escala parte del lado que ocupa el lienzo de 64×64 del símbolo (0,625 en el ícono base;
 *               más en el favicon para que se lea a 16 px; menos en el maskable por su zona segura).
 * @param radio  radio de las esquinas como fracción del lado (0 = a sangre; el sistema redondea).
 */
export function iconoApp(tamano: number, { escala = 0.625, radio = 116 / 512 } = {}) {
  const s = tamano;
  const lado = Math.round(s * escala);
  return new ImageResponse(
    (
      <div
        style={{
          width: s, height: s, display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: '#0A0A0B', borderRadius: radio * s,
        }}
      >
        <svg width={lado} height={lado} viewBox="0 0 64 64" fill="#FFFFFF">
          <rect x="13" y="9" width="12.5" height="46" rx="6.25" />
          <rect x="13" y="9" width="35" height="12.5" rx="6.25" />
          <rect x="13" y="27.5" width="24" height="12.5" rx="6.25" />
          <circle cx="46.5" cy="48.5" r="6.75" />
        </svg>
      </div>
    ),
    { width: s, height: s },
  );
}
