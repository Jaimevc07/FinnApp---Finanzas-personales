'use client';
// Selector de emoji dentro de una hoja: muestra el actual y despliega el catálogo agrupado, más un campo para
// escribir cualquier emoji (en el celular, con el teclado de emojis). Nulo = automático según el nombre.
import { Wand2 } from 'lucide-react';
import { useState } from 'react';
import { claveIcono, emojiDe, GRUPOS_ICONOS, nombreIcono } from '@/lib/iconos';
import { esEmoji } from '@/lib/icono-valido';
import { EmojiApple } from './emoji';
import { PastillaSuave, cx } from './botones';

/** El primer emoji de lo que se escribió (con sus uniones y variantes). */
function primerEmoji(texto: string): string | null {
  const seg = typeof Intl !== 'undefined' && 'Segmenter' in Intl
    ? [...new Intl.Segmenter('es', { granularity: 'grapheme' }).segment(texto)].map(x => x.segment)
    : Array.from(texto);
  return seg.find(g => esEmoji(g)) ?? null;
}

export function SelectorIcono({ valor, onCambio, nombre, respaldo, etiqueta = 'Emoji' }: {
  /** Clave del catálogo o emoji elegido; nulo = automático según el nombre */
  valor: string | null;
  onCambio: (clave: string | null) => void;
  /** Nombre del elemento, para sugerir el emoji automático */
  nombre: string;
  /** Clave cuando el nombre no sugiere ninguna */
  respaldo: string;
  etiqueta?: string;
}) {
  const [abierto, setAbierto] = useState(false);
  const [escrito, setEscrito] = useState('');
  const actual = claveIcono(valor, nombre, respaldo);
  const propio = !!valor && esEmoji(valor);

  return (
    <div className="rounded-2xl bg-surface-2 p-3">
      <div className="flex items-center gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-surface">
          <EmojiApple emoji={emojiDe(actual)} className="size-7" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[12px] font-semibold text-muted">{etiqueta}</p>
          <p className="truncate text-[14px] font-semibold">
            {!valor ? `Automático · ${nombreIcono(actual)}` : propio ? 'Elegido por ti' : nombreIcono(actual)}
          </p>
        </div>
        <PastillaSuave tono="neutro" className="bg-surface!" aria-expanded={abierto} onClick={() => setAbierto(a => !a)}>
          {abierto ? 'Listo' : 'Cambiar'}
        </PastillaSuave>
      </div>

      {abierto && (
        <div className="mt-3 grid max-h-[340px] content-start gap-3 overflow-y-auto overscroll-contain pr-1">
          <label className="flex h-12 shrink-0 items-center gap-2 rounded-xl bg-surface px-3">
            <span className="text-[13px] font-semibold text-muted">Escribe uno</span>
            <input value={escrito} inputMode="text" enterKeyHint="done" aria-label="Escribe cualquier emoji"
              placeholder="😀" maxLength={16}
              onChange={ev => {
                const e = primerEmoji(ev.target.value);
                setEscrito(e ?? '');
                if (e) onCambio(e);
              }}
              className="min-w-0 flex-1 bg-transparent text-[22px] outline-none placeholder:opacity-40" />
          </label>
          {valor && (
            <button type="button" onClick={() => { onCambio(null); setEscrito(''); }}
              className="foco flex h-11 shrink-0 items-center gap-2 rounded-xl bg-surface px-3 text-[13px] font-semibold text-ink-2 hover:text-ink">
              <Wand2 className="size-4" /> Automático según el nombre
            </button>
          )}
          {GRUPOS_ICONOS.map(g => (
            <div key={g.titulo} role="group" aria-label={g.titulo}>
              <p className="mb-1.5 text-[11px] font-semibold text-muted">{g.titulo}</p>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(44px,1fr))] gap-1.5">
                {g.opciones.map(op => {
                  const elegido = op.clave === valor;
                  return (
                    <button
                      key={op.clave}
                      type="button"
                      aria-pressed={elegido}
                      aria-label={op.nombre}
                      title={op.nombre}
                      onClick={() => { onCambio(op.clave); setEscrito(''); }}
                      className={cx(
                        'foco grid h-11 place-items-center rounded-xl transition active:scale-[0.96]',
                        elegido ? 'bg-accent-soft ring-2 ring-accent' : 'bg-surface hover:bg-surface-3',
                      )}
                    >
                      <EmojiApple emoji={op.emoji} className="size-6" />
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
