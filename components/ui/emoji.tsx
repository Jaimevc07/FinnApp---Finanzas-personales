'use client';
// Emoji con el dibujo de iPhone en todos los equipos (Windows y Android dibujan los suyos).
// La imagen sale del paquete emoji-datasource-apple por CDN; si no carga (sin conexión o un emoji
// sin archivo), se muestra el emoji del sistema.
import type { LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { cx } from './botones';

const CDN = 'https://cdn.jsdelivr.net/npm/emoji-datasource-apple@15.1.2/img/apple/64';

/** "🏋️" → "1f3cb-fe0f" (nombre del archivo en emoji-datasource) */
const codigo = (e: string) => Array.from(e).map(c => c.codePointAt(0)!.toString(16)).join('-');

/** Sin una clase de tamaño, 24 px (como los íconos de lucide). */
const conTamano = (className?: string) => (/(^|\s)(size-|w-|h-)/.test(className ?? '') ? className : cx('size-6', className));

export function EmojiApple({ emoji, className }: { emoji: string; className?: string }) {
  const [fallo, setFallo] = useState<string | null>(null);
  const clase = conTamano(className);
  if (fallo === emoji) {
    return <span className={cx('inline-grid shrink-0 place-items-center leading-none text-[0.95em]', clase)} aria-hidden>{emoji}</span>;
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={`${CDN}/${codigo(emoji)}.png`} alt="" aria-hidden draggable={false} loading="lazy" decoding="async"
      onError={() => setFallo(emoji)} className={cx('shrink-0 select-none object-contain', clase)} />
  );
}

const componentes = new Map<string, LucideIcon>();

/** Un emoji con la forma de un ícono de lucide (`<Icono className="size-5" />`): así todas las pantallas que
 *  pintan el ícono de una categoría, rubro, meta o lista muestran el emoji sin cambiar su código.
 *  Se guarda uno por emoji para que React no lo vuelva a montar en cada render. */
export function iconoEmoji(emoji: string): LucideIcon {
  let c = componentes.get(emoji);
  if (!c) {
    const Comp = ({ className }: { className?: string }) => <EmojiApple emoji={emoji} className={className} />;
    Comp.displayName = `Emoji(${emoji})`;
    c = Comp as unknown as LucideIcon;
    componentes.set(emoji, c);
  }
  return c;
}
