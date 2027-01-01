// Comercio o suscripción de un movimiento, dibujado como emoji de iPhone (desde 2027-01 la app usa emojis en vez de
// logos): el que sugiere su nombre (Spotify 🎧, iCloud ☁️, Tigo 📱) o el de su grupo (supermercado 🛒, droguería 💊…).
// Sobre un círculo neutro: lo que entra o sale lo dicen el signo y el verde o rojo del monto.
import type { Comercio, GrupoComercio } from '@/lib/comercios';
import { emojiPorNombre } from '@/lib/iconos';
import { cx } from './botones';
import { EmojiApple } from './emoji';

const TAMANOS = {
  /** Mini-tarjetas (18 px) */
  xs: { caja: 'size-[18px] rounded-md', emoji: 'size-[13px]' },
  /** Pastillas y filas compactas (28 px) */
  sm: { caja: 'size-7 rounded-[9px]', emoji: 'size-[18px]' },
  /** Filas de movimientos (44 px, igual que el tile de ícono) */
  md: { caja: 'size-11 rounded-2xl', emoji: 'size-6' },
  /** Vista previa del registro (56 px) */
  lg: { caja: 'size-14 rounded-[18px]', emoji: 'size-8' },
} as const;

const POR_GRUPO: Record<GrupoComercio, string> = {
  supermercado: '🛒', tienda: '🛍️', drogueria: '💊', domicilio: '🛵', transporte: '🚕', combustible: '⛽',
  suscripcion: '📺', servicio: '🧾',
};

/** Suscripciones y servicios conocidos: su emoji exacto */
const POR_ID: Record<string, string> = {
  netflix: '🍿', 'youtube-music': '🎵', youtube: '📺', spotify: '🎧', disney: '🏰', max: '📺', 'prime-video': '📺',
  paramount: '⛰️', crunchyroll: '🍥', deezer: '🎧', 'apple-music': '🎵', 'apple-tv': '📺', icloud: '☁️', apple: '🍎',
  'google-one': '☁️', gemini: '🤖', google: '🔎', claude: '🤖', chatgpt: '🤖', perplexity: '🤖', 'microsoft-365': '💻',
  canva: '🎨', notion: '📝', duolingo: '🦉', xbox: '🎮', playstation: '🎮', twitch: '🎮', 'smart-fit': '🏋️', bodytech: '🏋️',
  directv: '📡', claro: '📱', movistar: '📱', tigo: '📱', wom: '📱', etb: '🌐', enel: '💡', epm: '💡', vanti: '🔥',
  acueducto: '💧', 'air-e': '💡', celsia: '💡', emcali: '💡',
};

/** Tiendas, supermercados y demás: el emoji del grupo. Suscripciones y servicios: el de su nombre (Spotify 🎧, Tigo 📱). */
export const emojiComercio = (c: Comercio) => POR_ID[c.id] ??
  ((c.grupo === 'suscripcion' || c.grupo === 'servicio' ? emojiPorNombre(c.nombre) : null) ?? POR_GRUPO[c.grupo] ?? '🏪');

export function LogoComercio({ comercio, tamano = 'md', className }: { comercio: Comercio; tamano?: keyof typeof TAMANOS; className?: string }) {
  const t = TAMANOS[tamano];
  return (
    <span role="img" aria-label={comercio.nombre} title={comercio.nombre}
      className={cx('grid shrink-0 place-items-center bg-surface-2', t.caja, className)}>
      <EmojiApple emoji={emojiComercio(comercio)} className={t.emoji} />
    </span>
  );
}
