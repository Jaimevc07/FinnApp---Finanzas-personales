'use client';
// Recordatorio de pagos en Inicio (se cierra cuando quieras y vuelve si otro pago se acerca) y la hoja con el
// calendario del mes: qué día se paga cada gasto fijo, qué ya se pagó y qué llega de ingresos.
import { Bell, BellOff, CalendarDays, Check, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useDatos } from './proveedor';
import { BotonCircular, BotonPrimario, cx } from './ui/botones';
import { Vacio } from './ui/estructura';
import { Hoja } from './ui/hoja';
import { EmojiApple } from './ui/emoji';
import { LogoComercio } from './ui/logo-comercio';
import { detectarComercio } from '@/lib/comercios';
import { conSigno, copCorto, hoyISO } from '@/lib/formato';
import { emojiRubro, iconoRubro } from '@/lib/iconos';
import { etiquetaMes, mesActual } from '@/lib/meses';
import { avisoCerrado, cerrarAviso, estadoPago, pagosDelMes, porRecordar, silenciados, silenciar, type PagoDelMes } from '@/lib/pagos';

/** Se vuelve a pintar cuando se silencia un pago o se cierra el aviso (en esta pestaña o en otra). */
function useCambiosPagos() {
  const [, setN] = useState(0);
  useEffect(() => {
    const f = () => setN(n => n + 1);
    window.addEventListener('fh-pagos', f);
    window.addEventListener('storage', f);
    return () => { window.removeEventListener('fh-pagos', f); window.removeEventListener('storage', f); };
  }, []);
}

/** Pagos del mes en curso y los que toca recordar hoy. */
export function usePagosHoy() {
  useCambiosPagos();
  const { estado } = useDatos();
  const [listo, setListo] = useState(false);
  useEffect(() => setListo(true), []);
  const pagos = listo ? pagosDelMes(estado, mesActual(), hoyISO(), silenciados()) : [];
  return { pagos, pendientes: porRecordar(pagos) };
}

const TONO = { pos: 'text-pos-text', neg: 'text-neg-text', warn: 'text-warn-text', muted: 'text-muted' } as const;

/** Aviso en Inicio: los pagos que vencen en 5 días o menos, o que ya vencieron sin registrarse. */
export function AvisoPagos({ onAbrir }: { onAbrir: () => void }) {
  const { estado } = useDatos();
  const { pendientes } = usePagosHoy();
  const firma = pendientes.map(p => `${p.rubro.id}:${p.fecha}:${Math.sign(p.faltan ?? 0)}`).join('|');
  if (!pendientes.length || avisoCerrado(firma)) return null;
  const vencidos = pendientes.filter(p => (p.faltan ?? 0) < 0).length;
  const total = pendientes.reduce((s, p) => s + p.valor, 0);
  const primero = pendientes[0];
  const proximos = pendientes.length - vencidos;
  // Frase corta con palabras: "1 pago vencido y 2 esta semana", "Internet vence en 2 días", "3 pagos se acercan"
  const frase = vencidos
    ? <><b className="font-extrabold">{vencidos === 1 ? '1 pago vencido' : `${vencidos} pagos vencidos`}</b>{proximos > 0 && ` y ${proximos} por venir`}</>
    : pendientes.length === 1
      ? <><b className="font-extrabold">{primero.rubro.nombre}</b> {estadoPago(primero).texto.toLowerCase()}</>
      : <><b className="font-extrabold">{pendientes.length} pagos</b> se acercan</>;
  const caras = pendientes.slice(0, 3);
  return (
    <div role="status" className="flex h-[52px] items-center gap-1 rounded-full bg-surface pr-1 shadow-card">
      <button type="button" onClick={onAbrir}
        aria-label={`${vencidos ? `${vencidos} vencidos. ` : ''}${pendientes.map(p => `${p.rubro.nombre}: ${estadoPago(p).texto}`).join('. ')}. Total ${copCorto(total)}. Abrir el calendario de pagos`}
        className="foco flex h-full min-w-0 flex-1 items-center gap-2.5 rounded-full pl-4 text-left transition active:scale-[0.99]">
        {/* Punto de estado: rojo si algo venció, ámbar si solo se acerca (con su halo suave) */}
        <span aria-hidden className={cx('size-2.5 shrink-0 rounded-full', vencidos ? 'bg-neg shadow-[0_0_0_4px_var(--neg-soft)]' : 'bg-warn shadow-[0_0_0_4px_var(--warn-soft)]')} />
        <span className="min-w-0 flex-1 truncate text-[13.5px] font-semibold">
          {frase} · <span className="text-neg-text tabular-nums">−{copCorto(total)}</span>
        </span>
        <span className="flex shrink-0" aria-hidden>
          {caras.map(p => (
            <span key={`${p.rubro.id}-${p.fecha}`} className="-ml-2 grid size-[30px] place-items-center rounded-full bg-panel ring-2 ring-surface first:ml-0">
              <EmojiApple emoji={emojiRubro(p.rubro, estado.categorias.find(c => c.id === p.rubro.categoria_id))} className="size-[18px]" />
            </span>
          ))}
        </span>
      </button>
      <BotonCircular fantasma etiqueta="Cerrar el aviso" onClick={() => cerrarAviso(firma)} className="text-muted [&_svg]:size-4!">
        <X />
      </BotonCircular>
    </div>
  );
}

/** Botón del encabezado de Inicio: abre el calendario y lleva un punto si hay pagos por recordar. */
export function BotonCalendarioPagos({ onAbrir }: { onAbrir: () => void }) {
  const { pendientes } = usePagosHoy();
  return (
    <span className="relative">
      <BotonCircular fantasma etiqueta={pendientes.length ? `Calendario de pagos: ${pendientes.length} por pagar pronto` : 'Calendario de pagos'} onClick={onAbrir}>
        <CalendarDays />
      </BotonCircular>
      {pendientes.length > 0 && <span aria-hidden className="pointer-events-none absolute top-2 right-2 size-2.5 rounded-full bg-neg ring-2 ring-bg" />}
    </span>
  );
}

const DIAS_SEMANA = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

/** Hoja con el calendario de pagos del mes y la lista de cada uno. */
export function HojaCalendarioPagos({ abierta, onCerrar }: { abierta: boolean; onCerrar: () => void }) {
  useCambiosPagos();
  const { estado, abrirRegistro, puedeEditar } = useDatos();
  const hoy = hoyISO();
  const [mes, setMes] = useState(mesActual());
  const [dia, setDia] = useState<number | null>(null);
  useEffect(() => { if (abierta) { setMes(mesActual()); setDia(null); } }, [abierta]);

  const pagos = abierta ? pagosDelMes(estado, mes, hoy, silenciados()) : [];
  const meses = estado.periodos.map(p => p.id);
  const i = meses.indexOf(mes);
  const [a, m] = mes.split('-').map(Number);
  const diasMes = new Date(a, m, 0).getDate();
  const vacios = (new Date(a, m - 1, 1).getDay() + 6) % 7; // lunes primero
  const porDia = new Map<number, PagoDelMes[]>();
  for (const p of pagos) porDia.set(p.dia, [...(porDia.get(p.dia) ?? []), p]);
  const lista = dia ? porDia.get(dia) ?? [] : pagos;
  const salen = pagos.filter(p => !p.ingreso).reduce((s, p) => s + p.valor, 0);
  const pagado = pagos.filter(p => !p.ingreso && p.pagado).reduce((s, p) => s + p.valor, 0);

  function registrar(p: PagoDelMes) {
    onCerrar();
    abrirRegistro({ tipo: p.ingreso ? 'ingreso' : 'egreso', valor: p.valor, descripcion: p.rubro.nombre, categoria: p.categoria, rubro_id: p.rubro.id, fecha: hoy, mes });
  }

  return (
    <Hoja abierta={abierta} onCerrar={onCerrar} titulo="Calendario de pagos"
      subtitulo={pagos.length ? `${etiquetaMes(mes)} · pagado ${copCorto(pagado)} de ${copCorto(salen)}` : etiquetaMes(mes)}>
      {/* Mes */}
      <div className="flex items-center justify-between">
        <BotonCircular etiqueta="Mes anterior" onClick={() => { setMes(meses[i - 1]); setDia(null); }} disabled={i <= 0}><ChevronLeft /></BotonCircular>
        <p className="text-[15px] font-bold" aria-live="polite">{etiquetaMes(mes)}</p>
        <BotonCircular etiqueta="Mes siguiente" onClick={() => { setMes(meses[i + 1]); setDia(null); }} disabled={i < 0 || i >= meses.length - 1}><ChevronRight /></BotonCircular>
      </div>

      {/* Calendario */}
      <div className="mt-3 grid grid-cols-7 gap-1 text-center" role="grid" aria-label={`Pagos de ${etiquetaMes(mes)}`}>
        {DIAS_SEMANA.map((d, k) => <span key={k} className="pb-1 text-[11px] font-semibold text-muted" aria-hidden>{d}</span>)}
        {Array.from({ length: vacios }, (_, k) => <span key={`v${k}`} />)}
        {Array.from({ length: diasMes }, (_, k) => {
          const d = k + 1;
          const ps = porDia.get(d) ?? [];
          const esHoy = hoy === `${mes}-${String(d).padStart(2, '0')}`;
          const elegido = dia === d;
          return (
            <button key={d} type="button" disabled={!ps.length} onClick={() => setDia(elegido ? null : d)} aria-pressed={elegido}
              aria-label={`${d}${ps.length ? `: ${ps.map(p => `${p.rubro.nombre}, ${estadoPago(p).texto}`).join('; ')}` : ''}`}
              className={cx('foco flex h-12 flex-col items-center justify-center gap-1 rounded-2xl text-[14px] font-semibold tabular-nums transition',
                elegido ? 'bg-ink text-on-ink' : ps.length ? 'bg-surface hover:bg-surface-2' : 'text-muted',
                esHoy && !elegido && 'ring-2 ring-accent')}>
              {d}
              {ps.length > 0 && (
                <span className="flex gap-0.5" aria-hidden>
                  {ps.slice(0, 3).map(p => {
                    const t = estadoPago(p).tono;
                    return <span key={p.rubro.id} className={cx('size-1.5 rounded-full', p.ingreso || t === 'pos' ? 'bg-pos' : t === 'neg' ? 'bg-neg' : t === 'warn' ? 'bg-warn' : elegido ? 'bg-on-ink' : 'bg-ink-2')} />;
                  })}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Lista */}
      <div className="mt-5 flex items-center justify-between">
        <h3 className="text-[15px] font-bold">{dia ? `Día ${dia}` : 'Todos los pagos del mes'}</h3>
        {dia && <button type="button" onClick={() => setDia(null)} className="foco min-h-10 rounded-full px-2 text-[13px] font-semibold text-ink-2">Ver todo el mes</button>}
      </div>
      {!pagos.length ? (
        <Vacio icono={CalendarDays} titulo="Aún no hay fechas de pago"
          texto="En Presupuesto, toca un gasto fijo (arriendo, internet, una suscripción) y elige su «Día de pago». Aquí verás cuándo toca cada uno y te lo recordamos en Inicio."
          accion={<BotonPrimario href="/presupuesto" onClick={onCerrar}>Ir a Presupuesto</BotonPrimario>} />
      ) : (
        <ul className="mt-1 flex flex-col">
          {lista.map(p => <FilaPago key={p.rubro.id} p={p} puedeRegistrar={puedeEditar && !p.pagado && mes === mesActual()} onRegistrar={() => registrar(p)} />)}
        </ul>
      )}
    </Hoja>
  );
}

function FilaPago({ p, puedeRegistrar, onRegistrar }: { p: PagoDelMes; puedeRegistrar: boolean; onRegistrar: () => void }) {
  const { estado } = useDatos();
  const est = estadoPago(p);
  const comercio = p.rubro.icono ? null : detectarComercio(p.rubro.nombre);
  const Icono = iconoRubro(p.rubro, estado.categorias.find(c => c.id === p.rubro.categoria_id));
  return (
    <li className="flex items-center gap-1">
      <button type="button" onClick={puedeRegistrar ? onRegistrar : undefined} disabled={!puedeRegistrar}
        className="foco flex min-h-14 min-w-0 flex-1 items-center gap-3 rounded-2xl px-1 py-2 text-left transition enabled:hover:bg-surface disabled:cursor-default">
        {comercio ? <LogoComercio comercio={comercio} /> : (
          <span className={cx('grid size-11 shrink-0 place-items-center rounded-2xl', p.ingreso ? 'bg-pos-soft text-pos-text' : 'bg-surface-2 text-ink-2')}>
            <Icono className="size-5" strokeWidth={1.9} />
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[14px] font-semibold">{p.rubro.nombre}</span>
          <span className={cx('flex items-center gap-1 text-[12px] font-semibold', TONO[est.tono])}>
            {p.pagado && <Check className="size-3.5 shrink-0" strokeWidth={3} />}
            <span className="truncate">Día {p.dia} · {est.texto}{puedeRegistrar ? ' · toca para registrarlo' : ''}</span>
          </span>
        </span>
        <span className={cx('shrink-0 text-[14px] font-bold whitespace-nowrap tabular-nums', p.ingreso ? 'text-pos-text' : 'text-ink')}>
          {conSigno(p.valor, p.ingreso ? 'ingreso' : 'egreso')}
        </span>
      </button>
      {!p.ingreso && (
        <BotonCircular fantasma etiqueta={p.silenciado ? `Volver a recordar ${p.rubro.nombre}` : `No recordar ${p.rubro.nombre} en Inicio`}
          onClick={() => silenciar(p.rubro.id, !p.silenciado)} className={cx('[&_svg]:size-[18px]!', p.silenciado ? 'text-muted' : 'text-ink-2')}>
          {p.silenciado ? <BellOff /> : <Bell />}
        </BotonCircular>
      )}
    </li>
  );
}
