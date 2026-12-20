'use client';
// Estructura de la app: barra lateral, contenido, barra inferior, hoja de registro y avisos.
import { CloudOff, Eye } from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, type ReactNode } from 'react';
import { HojaRegistro } from './hoja-registro';
import { HojaRecibo } from './recibo';
import { TirarParaActualizar } from './tirar-para-actualizar';
import { BarraLateral, NavegacionInferior, SOLO_HOGAR, SOLO_NEGOCIO } from './navegacion';
import { HojaCobro } from './negocio/hoja-cobro';
import { HojaPedido } from './negocio/hoja-pedido';
import { TomaPedido } from './negocio/toma-pedido';
import { useFinanzas } from './proveedor';
import { cx } from './ui/botones';
import { Esqueleto } from './ui/estructura';
import { tonoDeRuta } from '@/lib/tono';
import { realPorRubro, valorCelda } from '@/lib/calculos';
import { hoyISO } from '@/lib/formato';

function AbrirDesdeAtajo() {
  // Atajo del ícono instalado (/movimientos?nuevo=1) y notificaciones: ?nuevo=1 abre el registro (con &rubro=&mes=,
  // ya lleno con ese ítem y lo que falta de él en el mes) y ?recibo=ID abre el recibo. Luego se limpia la dirección.
  const params = useSearchParams();
  const router = useRouter();
  const path = usePathname();
  const { abrirRegistro, verRecibo, estado } = useFinanzas();
  useEffect(() => {
    if (!estado) return;
    const nuevo = params.get('nuevo') === '1';
    const recibo = Number(params.get('recibo'));
    if (!nuevo && !(recibo > 0)) return;
    router.replace(path, { scroll: false });
    if (recibo > 0) { verRecibo(recibo); return; }
    const rubro = estado.rubros.find(r => r.id === Number(params.get('rubro')));
    const cat = rubro && estado.categorias.find(c => c.id === rubro.categoria_id);
    const mesParam = params.get('mes') ?? '';
    const mes = /^\d{4}-\d{2}$/.test(mesParam) ? mesParam : hoyISO().slice(0, 7);
    if (!rubro || !cat) { abrirRegistro(); return; }
    const plan = valorCelda(estado, rubro, mes);
    const antes = realPorRubro(estado, mes, rubro.id);
    abrirRegistro({
      tipo: cat.seccion === 'ingreso' ? 'ingreso' : 'egreso', valor: Math.round(plan > antes ? plan - antes : plan),
      descripcion: rubro.nombre, categoria: cat.nombre, rubro_id: rubro.id, mes, fecha: hoyISO(),
    });
  }, [params, estado, abrirRegistro, verRecibo, router, path]);
  return null;
}

export function Shell({ children }: { children: ReactNode }) {
  const { aviso, avisoAccion, conexion, estado, puedeEditar, esNegocio } = useFinanzas();
  // El color de la pestaña: toda la interfaz pasa suave de un tono al otro (@property en globals.css)
  const path = usePathname();
  const router = useRouter();
  useEffect(() => { document.documentElement.dataset.tono = tonoDeRuta(path); }, [path]);
  // Un negocio no tiene presupuesto, deudas ni listas; un hogar no tiene productos ni carta
  const ajena = !!estado && (esNegocio ? SOLO_HOGAR : SOLO_NEGOCIO).some(p => path.startsWith(p));
  useEffect(() => { if (ajena) router.replace('/'); }, [ajena, router]);
  return (
    <div className="min-h-dvh lg:flex">
      <BarraLateral />
      {/* overflow-x-clip + relative: nada que se pase de ancho (ni lo posicionado en absoluto) mueve la página de lado;
          a diferencia de overflow-hidden, no rompe lo sticky */}
      <main className="relative min-w-0 flex-1 overflow-x-clip pb-[calc(84px+env(safe-area-inset-bottom))] lg:pb-12">
        {conexion === 'sin-conexion' && (
          <div className="flex items-center justify-center gap-2 bg-ink px-4 py-2 text-[12px] font-medium text-on-ink">
            <CloudOff className="size-4" /> Sin conexión con el servidor: ves la última copia guardada.
          </div>
        )}
        {estado && !puedeEditar && (
          <div className="flex items-center justify-center gap-2 bg-surface-2 px-4 py-2 text-[12px] font-medium text-ink-2">
            <Eye className="size-4 shrink-0" /> Solo lectura en «{estado.cuaderno?.nombre}»: puedes ver todo, pero no editar.
          </div>
        )}
        <div className="mx-auto w-full max-w-[480px] px-4 md:max-w-[720px] lg:max-w-[1200px] lg:px-8">{ajena ? null : children}</div>
      </main>
      <NavegacionInferior />
      <TirarParaActualizar />
      <HojaRegistro />
      <HojaRecibo />
      {esNegocio && (
        <>
          <TomaPedido />
          <HojaPedido />
          <HojaCobro />
        </>
      )}
      <Suspense>
        <AbrirDesdeAtajo />
      </Suspense>
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-[calc(76px+env(safe-area-inset-bottom))] z-50 flex justify-center px-4 lg:bottom-8"
      >
        {aviso && (
          <p className="pointer-events-auto flex items-center gap-3 rounded-full bg-ink py-3 pr-2 pl-5 text-[13px] font-medium text-on-ink shadow-fin">
            <span className={cx(!avisoAccion && 'pr-2')}>{aviso}</span>
            {avisoAccion && (
              <button type="button" onClick={avisoAccion.fn}
                className="foco -my-2 h-10 shrink-0 rounded-full px-3 font-bold underline underline-offset-2 transition hover:opacity-80">
                {avisoAccion.etiqueta}
              </button>
            )}
          </p>
        )}
      </div>
    </div>
  );
}

/** Muestra esqueletos hasta que llegan los datos. */
export function ConDatos({ children }: { children: ReactNode }) {
  const { estado, periodoId } = useFinanzas();
  if (!estado || !periodoId) {
    return (
      <div className="flex flex-col gap-4 pt-6" aria-busy="true" aria-label="Cargando">
        <Esqueleto className="h-10 w-2/3" />
        <Esqueleto className="mx-auto h-12 w-1/2" />
        <Esqueleto className="mx-auto aspect-[1.586] w-full max-w-[340px]" />
        <Esqueleto className="h-40" />
      </div>
    );
  }
  return <>{children}</>;
}
