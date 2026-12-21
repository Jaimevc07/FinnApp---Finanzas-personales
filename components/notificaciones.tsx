'use client';
// Ajustes › Notificaciones: activar los avisos en este dispositivo, elegir cuáles y mandar uno de prueba.
import { Bell, BellOff, BellRing, Send, Share, SquarePlus, TriangleAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useDatos } from './proveedor';
import { BotonPrimario, PastillaSuave } from './ui/botones';
import { Tarjeta } from './ui/estructura';
import { Interruptor } from './ui/interruptor';
import { INFO_AVISOS, TIPOS_AVISO, type TipoAviso } from '@/lib/avisos';
import { activarPush, desactivarPush, estadoPush, guardarTipos, probarPush, tiposGuardados, type EstadoPush } from '@/lib/push-cliente';

export function TarjetaNotificaciones({ plana }: { plana?: boolean } = {}) {
  const { estado, esNegocio, avisar } = useDatos();
  const cuadernoId = estado.cuaderno?.id;
  const visibles = TIPOS_AVISO.filter(t => (esNegocio ? !INFO_AVISOS[t].soloHogar : !INFO_AVISOS[t].soloNegocio));
  const [est, setEst] = useState<EstadoPush | null>(null);
  const [tipos, setTipos] = useState<TipoAviso[] | null>(null);
  const [ocupado, setOcupado] = useState(false);

  async function leer() {
    const e = await estadoPush();
    const t = e === 'activo' ? await tiposGuardados(cuadernoId) : null;
    // Suscrito en el navegador pero no en este cuaderno: se ofrece activar aquí también
    setEst(e === 'activo' && !t ? 'apagado' : e);
    setTipos(t);
  }
  useEffect(() => { leer(); }, [cuadernoId]); // eslint-disable-line react-hooks/exhaustive-deps

  async function con(fn: () => Promise<void>, ok?: string) {
    setOcupado(true);
    try { await fn(); if (ok) avisar(ok); } catch (e) { avisar(e instanceof Error ? e.message : 'No se pudo'); } finally { setOcupado(false); await leer(); }
  }

  function cambiarTipo(t: TipoAviso, si: boolean) {
    const nuevos = si ? [...(tipos ?? []), t] : (tipos ?? []).filter(x => x !== t);
    setTipos(nuevos);
    guardarTipos(cuadernoId, nuevos).catch(() => avisar('No se pudo guardar'));
  }

  return (
    <Tarjeta plana={plana} titulo="Notificaciones" subtitulo="Avisos en este dispositivo, aunque la app esté cerrada">
      {est === null ? (
        <div className="h-24 animate-pulse rounded-2xl bg-surface-2" />
      ) : est === 'instalar-iphone' ? (
        <div className="rounded-2xl bg-surface-2 p-4 text-[13px] leading-relaxed text-ink-2">
          <p className="flex items-center gap-2 font-semibold text-ink"><BellRing className="size-4" /> En iPhone, primero instala la app</p>
          <p className="mt-1.5">Las notificaciones funcionan con la app en la pantalla de inicio (iOS 16.4 o más nuevo):</p>
          <ol className="mt-1.5 list-decimal space-y-1 pl-5">
            <li>En Safari toca <Share className="inline size-4 align-text-bottom" /> Compartir.</li>
            <li>Elige <SquarePlus className="inline size-4 align-text-bottom" /> «Agregar a inicio».</li>
            <li>Abre la app desde ese ícono y vuelve aquí.</li>
          </ol>
        </div>
      ) : est === 'sin-soporte' ? (
        <p className="flex items-start gap-2 rounded-2xl bg-surface-2 p-4 text-[13px] text-ink-2">
          <BellOff className="mt-0.5 size-4 shrink-0" /> Este navegador no permite notificaciones. Prueba con Chrome o Edge, o con la app instalada.
        </p>
      ) : est === 'bloqueado' ? (
        <p className="flex items-start gap-2 rounded-2xl bg-warn-soft p-4 text-[13px] text-warn-text">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" /> Las notificaciones están bloqueadas para esta app. Actívalas en los ajustes del navegador (el candado junto a la dirección) o del celular y vuelve aquí.
        </p>
      ) : est === 'apagado' ? (
        <div className="flex flex-col items-start gap-3">
          <p className="text-[13px] leading-relaxed text-ink-2">
            Te avisamos de pagos que se acercan, el sueldo del día, el presupuesto en riesgo y más. En Android, con botones como
            «Ya lo pagué» para registrar sin abrir la app.
          </p>
          <BotonPrimario disabled={ocupado} onClick={() => con(() => activarPush(cuadernoId, visibles), 'Notificaciones activadas')}>
            <Bell /> {ocupado ? 'Activando…' : 'Activar notificaciones'}
          </BotonPrimario>
        </div>
      ) : (
        <>
          <ul className="-mx-1 flex flex-col divide-y divide-line">
            {visibles.map(t => (
              <li key={t} className="flex items-center gap-3 px-1 py-2">
                <span className="min-w-0 flex-1">
                  <span className="block text-[14px] font-semibold">{INFO_AVISOS[t].titulo}</span>
                  <span className="block text-[12px] leading-snug text-muted">{INFO_AVISOS[t].texto}</span>
                </span>
                <Interruptor activo={!!tipos?.includes(t)} etiqueta={INFO_AVISOS[t].titulo} onCambio={v => cambiarTipo(t, v)} />
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[12px] text-muted">Los avisos del día llegan a las 7:00 a. m.; el recordatorio de registrar, a las 8:00 p. m.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <PastillaSuave icono={Send} disabled={ocupado} onClick={() => con(() => probarPush(cuadernoId), 'Aviso de prueba enviado')}>Probar</PastillaSuave>
            <PastillaSuave icono={BellOff} tono="neutro" disabled={ocupado} onClick={() => con(() => desactivarPush(cuadernoId), 'Notificaciones desactivadas en este dispositivo')}>
              Desactivar aquí
            </PastillaSuave>
          </div>
        </>
      )}
    </Tarjeta>
  );
}
