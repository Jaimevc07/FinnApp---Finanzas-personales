'use client';
// Dictado por voz con el reconocimiento que ya trae el navegador (Web Speech API, español de Colombia).
// Sin servidor propio ni costo. En Chrome el audio lo convierte Google y en Safari, Apple; donde no existe
// (Firefox) el botón no aparece y queda el micrófono del teclado del celular.
import { Mic, Square } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { cx } from './botones';

type ResultadoVoz = { isFinal: boolean; 0: { transcript: string } };
type EventoVoz = { resultIndex: number; results: ArrayLike<ResultadoVoz> };
type Reconocedor = {
  lang: string; interimResults: boolean; continuous: boolean; maxAlternatives: number;
  onresult: ((e: EventoVoz) => void) | null; onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null;
  start: () => void; stop: () => void; abort: () => void;
};
type ConstructorReconocedor = new () => Reconocedor;

function constructorVoz(): ConstructorReconocedor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { SpeechRecognition?: ConstructorReconocedor; webkitSpeechRecognition?: ConstructorReconocedor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const ERRORES: Record<string, string> = {
  'not-allowed': 'No se dio permiso al micrófono. Actívalo en los permisos del navegador.',
  'service-not-allowed': 'El navegador no permite dictar aquí. Usa el micrófono del teclado.',
  'no-speech': 'No te escuché. Toca el micrófono e intenta otra vez.',
  'audio-capture': 'No se encontró un micrófono.',
  network: 'Sin conexión: el dictado del navegador necesita internet. Usa el micrófono del teclado.',
};

/** Dictado: `texto` crece mientras se habla (con lo parcial) y se detiene solo al hacer silencio. */
export function useDictado(alTexto: (texto: string) => void) {
  const [disponible, setDisponible] = useState(false);
  const [escuchando, setEscuchando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const rec = useRef<Reconocedor | null>(null);
  const alTextoRef = useRef(alTexto);
  useEffect(() => { alTextoRef.current = alTexto; });

  useEffect(() => { setDisponible(!!constructorVoz()); return () => rec.current?.abort(); }, []);

  const detener = useCallback(() => { rec.current?.stop(); }, []);

  const iniciar = useCallback(() => {
    const C = constructorVoz();
    if (!C) return;
    rec.current?.abort();
    const r = new C();
    r.lang = 'es-CO';
    r.interimResults = true;
    r.continuous = false;
    r.maxAlternatives = 1;
    r.onresult = e => {
      let texto = '';
      for (let i = 0; i < e.results.length; i++) texto += e.results[i][0].transcript;
      alTextoRef.current(texto.trim());
    };
    r.onerror = e => { if (e.error !== 'aborted') setError(ERRORES[e.error] ?? 'No se pudo dictar. Intenta otra vez.'); };
    r.onend = () => setEscuchando(false);
    rec.current = r;
    setError(null);
    setEscuchando(true);
    try { r.start(); } catch { setEscuchando(false); }
  }, []);

  return { disponible, escuchando, error, iniciar, detener };
}

/** Botón de micrófono de 44 px: late mientras escucha y vuelve a tocarse para parar. */
export function BotonMicrofono({ escuchando, onIniciar, onDetener, className }: {
  escuchando: boolean; onIniciar: () => void; onDetener: () => void; className?: string;
}) {
  return (
    <button type="button" onClick={escuchando ? onDetener : onIniciar}
      aria-label={escuchando ? 'Dejar de escuchar' : 'Dictar por voz'} aria-pressed={escuchando} title={escuchando ? 'Dejar de escuchar' : 'Dictar por voz'}
      className={cx('foco relative grid size-11 shrink-0 place-items-center rounded-full transition active:scale-[0.94]',
        escuchando ? 'bg-accent-fill text-accent-ink' : 'bg-ink text-on-ink hover:opacity-90', className)}>
      {escuchando && <span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-accent/40 motion-reduce:animate-none" />}
      {escuchando ? <Square className="relative size-4 fill-current" /> : <Mic className="relative size-5" />}
    </button>
  );
}
