'use client';
// Inicio estilo billetera: encabezado, el mes y una tarjeta negra con lo que les queda (entró frente a salió) y, debajo,
// el panel de fijos del mes (lo que sale y entra igual cada mes) con los avisos y los movimientos del mes.
// El ojito al lado del valor oculta los montos en toda la app.
import { ChevronRight, Settings, TriangleAlert, Wallet } from 'lucide-react';
import Link from 'next/link';
import { Suspense, useState } from 'react';
import { PantallaPedidos } from '@/components/negocio/pantalla-pedidos';
import { AvisoMesFuera } from '@/components/aviso-mes';
import { AvisoPagos, BotonCalendarioPagos, HojaCalendarioPagos } from '@/components/pagos';
import { ResumenInicio } from '@/components/resumen-saldo';
import { MovimientosDelMes } from '@/components/resumen-inicio';
import { etiquetaMes, mesActual } from '@/lib/meses';
import { useDatos } from '@/components/proveedor';
import { ConDatos } from '@/components/shell';
import { BotonCircular } from '@/components/ui/botones';
import { FijosInicio } from '@/components/fijos-inicio';
import { BotonTema } from '@/components/boton-tema';
import { iniciales as inicialesDe, miembroDe, primerNombre } from '@/lib/miembros';
import { planVsReal, tablero } from '@/lib/calculos';
import { copCorto } from '@/lib/formato';

export default function Inicio() {
  return (
    <ConDatos>
      <SegunCuaderno />
    </ConDatos>
  );
}

/** En un cuaderno de negocio el inicio son los pedidos; en uno de hogar, el tablero del mes. */
function SegunCuaderno() {
  const { esNegocio } = useDatos();
  return esNegocio ? <Suspense><PantallaPedidos /></Suspense> : <Tablero />;
}

function Tablero() {
  const { estado, fila, filas, periodoId } = useDatos();
  const [calendario, setCalendario] = useState(false);
  const t = tablero(estado, filas);
  const hoy = mesActual();
  const real = planVsReal(estado, periodoId, fila);
  const ultimo = estado.periodos.at(-1);
  const c = estado.config;
  if (!fila) return null;

  const mes = fila.periodo.etiqueta;
  const iniciales = c.hogar.replace(/^Hogar\s+/i, '').split(/\s*&\s*|\s+y\s+/).map(x => x[0]).join('&').slice(0, 3);
  const fuera = Math.round(real.fueraDelPlan) > 0;
  const yo = miembroDe(estado, estado.yo);

  return (
    <>
      {/* Encabezado bajo sobre el fondo de la app y, debajo, el resumen del mes */}
      <div className="-mx-4 lg:mx-0 lg:mt-6">
        <header className="flex items-center justify-between gap-3 px-4 pt-[max(env(safe-area-inset-top),6px)] pb-2 lg:px-0 lg:pt-0">
          <Link href="/cuadernos" aria-label={`Cuaderno ${estado.cuaderno?.nombre ?? c.hogar}. Cambiar de cuaderno`}
            className="foco group -ml-1 flex min-h-11 min-w-0 items-center gap-2.5 rounded-full py-1 pr-2 pl-1 transition hover:bg-surface active:scale-[0.98]">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-ink text-[11px] font-extrabold text-on-ink" aria-hidden>
              {yo ? inicialesDe(yo.nombre) : iniciales || 'FH'}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-[11px] font-medium leading-tight text-muted">{yo ? `Hola, ${primerNombre(yo.nombre)}` : 'Cuaderno'}</span>
              <span className="flex min-w-0 items-center gap-0.5 text-[15px] font-semibold leading-tight">
                <span className="truncate">{estado.cuaderno?.nombre ?? c.hogar}</span>
                <ChevronRight className="size-4 shrink-0 text-muted transition group-hover:translate-x-0.5" aria-hidden />
              </span>
            </span>
          </Link>
          <div className="-mr-2 flex shrink-0 items-center">
            <BotonCalendarioPagos onAbrir={() => setCalendario(true)} />
            <BotonTema fantasma />
            <BotonCircular fantasma etiqueta="Ajustes" href="/ajustes" className="lg:hidden"><Settings /></BotonCircular>
          </div>
        </header>

        {/* Resumen del mes: solo lo que entró frente a lo que salió */}
        <div className="px-4 lg:px-0">
          <ResumenInicio />
        </div>
      </div>

      {/* Recordatorio de pagos: se cierra con la X y vuelve si otro pago se acerca */}
      <div className="mt-3 empty:hidden">
        <AvisoPagos onAbrir={() => setCalendario(true)} />
      </div>

      {!estado.periodos.some(p => p.id === hoy) && (
        <div className="mt-4 empty:hidden">
          <AvisoMesFuera
            mesId={hoy}
            titulo={`Estamos en ${etiquetaMes(hoy)} y no está en el plan`}
            texto={`El plan va de ${estado.periodos[0]?.etiqueta} a ${ultimo?.etiqueta}. Agrégalo para presupuestar el mes en curso y que cuenten los movimientos que registres.`}
          />
        </div>
      )}

      {/* Fijos del mes, avisos y movimientos */}
      <div className="mt-6 flex min-w-0 flex-col">
          <FijosInicio montado={false}>
            {(fuera || t.vacio) && (
              <div className="mt-4 flex flex-col gap-2">
                {fuera && (
                  <Link href="/movimientos" className="foco flex items-center gap-3 rounded-[20px] bg-surface p-3.5 shadow-card transition hover:bg-surface-2">
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-bg text-neg-text"><TriangleAlert className="size-[18px]" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[14px] font-bold text-neg-text">−{copCorto(real.fueraDelPlan)} fuera del plan</span>
                      <span className="block text-[12px] text-muted">Gastos sin ítem del presupuesto o que pasan su tope</span>
                    </span>
                    <ChevronRight className="size-5 shrink-0 text-muted" />
                  </Link>
                )}
                {t.vacio && (
                  <Link href="/presupuesto" className="foco flex items-center gap-3 rounded-[20px] bg-surface p-3.5 shadow-card transition hover:bg-surface-2">
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-bg text-ink"><Wallet className="size-[18px]" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[14px] font-bold">El presupuesto de {mes} está en $ 0</span>
                      <span className="block text-[12px] text-muted">Ármenlo para saber cuánto pueden gastar</span>
                    </span>
                    <ChevronRight className="size-5 shrink-0 text-muted" />
                  </Link>
                )}
              </div>
            )}

            <div className="mt-5">
              <MovimientosDelMes />
            </div>
          </FijosInicio>
      </div>

      <HojaCalendarioPagos abierta={calendario} onCerrar={() => setCalendario(false)} />
    </>
  );
}
