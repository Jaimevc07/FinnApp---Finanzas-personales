// Qué se acepta guardar como ícono: una clave del catálogo (lib/iconos.ts) o un emoji que eligió el usuario.

const CLAVE = /^[a-z0-9-]{1,40}$/;
/** Un emoji (con tono de piel, variantes y uniones ZWJ) o una bandera; nada de texto suelto. */
const EMOJI = /^(?=.*[\p{Extended_Pictographic}\p{Regional_Indicator}])[\p{Extended_Pictographic}\p{Emoji_Component}\p{Regional_Indicator}‍️⃣]+$/u;

export const esEmoji = (v: string) => v.length <= 16 && EMOJI.test(v);

export const iconoValido = (v: unknown): string | null =>
  typeof v === 'string' && (CLAVE.test(v) || esEmoji(v)) ? v : null;
