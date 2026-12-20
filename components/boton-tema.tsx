'use client';
// Cambia entre claro y oscuro con un toque (en Ajustes también se puede volver a "el del sistema").
import { Moon, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';
import { aplicarTema, esOscuro, temaGuardado } from '@/lib/tema';
import { BotonCircular } from './ui/botones';

export function BotonTema({ className, fantasma }: { className?: string; fantasma?: boolean }) {
  const [oscuro, setOscuro] = useState<boolean | null>(null);
  useEffect(() => { setOscuro(esOscuro(temaGuardado())); }, []);
  const cambiar = () => {
    const nuevo = !(oscuro ?? esOscuro(temaGuardado()));
    aplicarTema(nuevo ? 'oscuro' : 'claro');
    setOscuro(nuevo);
  };
  return (
    <BotonCircular etiqueta={oscuro ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'} onClick={cambiar} className={className} fantasma={fantasma}>
      {/* Hasta saber el tema (después de montar) se muestra la luna, para no desajustar la hidratación */}
      <span key={String(oscuro)} className="grid place-items-center animate-[girar-tema_320ms_ease-out] motion-reduce:animate-none">
        {oscuro ? <Sun /> : <Moon />}
      </span>
    </BotonCircular>
  );
}
