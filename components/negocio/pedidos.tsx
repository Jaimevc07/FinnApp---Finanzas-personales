'use client';
// Pedidos del negocio en el cliente. No viajan en el estado del cuaderno (crecen sin límite): se piden a
// /api/pedidos al entrar, al volver a la pestaña y cada 5 s mientras alguna pantalla los está mirando.
// También guarda qué hoja está abierta (tomar pedido, ver pedido, cobrar) para abrirlas desde cualquier parte.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { DatosPedido, Estado, Pedido, RespuestaPedidos } from '@/lib/tipos';
import { useFinanzas } from '../proveedor';

type Toma = { abierta: boolean; pedido: Pedido | null };
type ConEstado = { pedido: Pedido; estado: Estado };

type Ctx = {
  /** Los de hoy más los que están por cobrar; null mientras llega la primera respuesta */
  pedidos: Pedido[] | null;
  /** Hoy en hora de Colombia (lo dice el servidor) */
  hoy: string;
  /** Total cobrado hoy, de cualquier pedido */
  cobradoHoy: number;
  error: string | null;
  recargar: () => Promise<void>;
  /** La pantalla que muestra pedidos llama a esto al montarse: mientras haya alguna, se consulta cada 5 s */
  observar: () => () => void;
  /** Pedidos de otro día (creados o cobrados ese día); no se guardan aquí */
  pedirDia: (dia: string) => Promise<RespuestaPedidos>;

  crear: (d: DatosPedido) => Promise<Pedido>;
  editar: (id: number, d: Partial<DatosPedido>) => Promise<Pedido>;
  pagar: (id: number, valor: number, medio: string) => Promise<Pedido>;
  deshacerPago: (id: number, pagoId: number) => Promise<Pedido>;
  cancelar: (id: number, motivo: string) => Promise<Pedido>;

  toma: Toma;
  /** Sin pedido: uno nuevo. Con pedido: editarlo. */
  abrirToma: (p?: Pedido | null) => void;
  cerrarToma: () => void;
  /** Pedido que se está viendo (su recibo) */
  viendo: { abierto: boolean; pedido: Pedido | null };
  verPedido: (p: Pedido) => void;
  cerrarPedido: () => void;
  cobro: { abierto: boolean; pedido: Pedido | null };
  abrirCobro: (p: Pedido) => void;
  cerrarCobro: () => void;
};

const Contexto = createContext<Ctx | null>(null);
const CADA = 5000;

export function ProveedorPedidos({ children }: { children: React.ReactNode }) {
  const { pedir, ponerEstado, esNegocio, avisar } = useFinanzas();
  const [datos, setDatos] = useState<RespuestaPedidos | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [observadores, setObservadores] = useState(0);
  const [toma, setToma] = useState<Toma>({ abierta: false, pedido: null });
  const [viendo, setViendo] = useState<Ctx['viendo']>({ abierto: false, pedido: null });
  const [cobro, setCobro] = useState<Ctx['cobro']>({ abierto: false, pedido: null });
  // Cambios en vuelo: una consulta que salió antes de guardar no debe pisar lo recién guardado
  const version = useRef(0);
  const enVuelo = useRef(false);

  const recargar = useCallback(async () => {
    if (!esNegocio || enVuelo.current) return;
    enVuelo.current = true;
    const v = version.current;
    try {
      const r = await pedir<RespuestaPedidos>('GET', 'pedidos', undefined, true);
      if (v === version.current) { setDatos(r); setError(null); }
    } catch (e) {
      setError(e instanceof TypeError ? 'Sin conexión: no se pudieron traer los pedidos' : e instanceof Error ? e.message : 'No se pudieron traer los pedidos');
    } finally {
      enVuelo.current = false;
    }
  }, [esNegocio, pedir]);

  // Primera carga y consulta periódica: solo con la pestaña a la vista y alguna pantalla mirando
  useEffect(() => {
    if (!esNegocio) return;
    recargar();
    if (!observadores) return;
    const tic = () => { if (document.visibilityState === 'visible') recargar(); };
    const reloj = setInterval(tic, CADA);
    document.addEventListener('visibilitychange', tic);
    window.addEventListener('focus', tic);
    window.addEventListener('online', tic);
    return () => {
      clearInterval(reloj);
      document.removeEventListener('visibilitychange', tic);
      window.removeEventListener('focus', tic);
      window.removeEventListener('online', tic);
    };
  }, [esNegocio, observadores, recargar]);

  // Si otro dispositivo cambió el pedido que se está viendo o cobrando, las hojas abiertas lo reflejan
  useEffect(() => {
    if (!datos) return;
    const porId = new Map(datos.pedidos.map(p => [p.id, p]));
    const fresco = (p: Pedido | null) => (p ? porId.get(p.id) : undefined);
    setViendo(v => { const p = fresco(v.pedido); return p && p !== v.pedido ? { ...v, pedido: p } : v; });
    setCobro(c => { const p = fresco(c.pedido); return p && p !== c.pedido ? { ...c, pedido: p } : c; });
  }, [datos]);

  const observar = useCallback(() => {
    setObservadores(n => n + 1);
    return () => setObservadores(n => Math.max(0, n - 1));
  }, []);

  /** Deja un pedido guardado en la lista y en las hojas abiertas que lo estén mostrando. */
  const poner = useCallback((p: Pedido) => {
    version.current++;
    setDatos(d => (d ? { ...d, pedidos: d.pedidos.some(x => x.id === p.id) ? d.pedidos.map(x => (x.id === p.id ? p : x)) : [p, ...d.pedidos] } : d));
    setViendo(v => (v.pedido?.id === p.id ? { ...v, pedido: p } : v));
    setCobro(c => (c.pedido?.id === p.id ? { ...c, pedido: p } : c));
    return p;
  }, []);

  const mutaciones = useMemo(() => ({
    pedirDia: (dia: string) => pedir<RespuestaPedidos>('GET', `pedidos?dia=${encodeURIComponent(dia)}`, undefined, true),
    crear: async (d: DatosPedido) => poner((await pedir<{ pedido: Pedido }>('POST', 'pedidos', d)).pedido),
    editar: async (id: number, d: Partial<DatosPedido>) => poner((await pedir<{ pedido: Pedido }>('PATCH', `pedidos/${id}`, d)).pedido),
    pagar: async (id: number, valor: number, medio: string) => {
      const r = await pedir<ConEstado>('POST', `pedidos/${id}/pagos`, { valor, medio });
      ponerEstado(r.estado);
      setDatos(d => (d ? { ...d, cobrado: d.cobrado + valor } : d));
      return poner(r.pedido);
    },
    deshacerPago: async (id: number, pagoId: number) => {
      const r = await pedir<ConEstado>('DELETE', `pedidos/${id}/pagos/${pagoId}`);
      ponerEstado(r.estado);
      const p = poner(r.pedido);
      // Lo cobrado hoy pudo bajar (si el pago era de hoy): se vuelve a pedir
      recargar();
      return p;
    },
    cancelar: async (id: number, motivo: string) => poner((await pedir<{ pedido: Pedido }>('POST', `pedidos/${id}/cancelar`, { motivo })).pedido),
  }), [pedir, poner, ponerEstado, recargar]);

  const valor = useMemo<Ctx>(() => ({
    pedidos: datos?.pedidos ?? null,
    hoy: datos?.hoy ?? '',
    cobradoHoy: datos?.cobrado ?? 0,
    error,
    recargar,
    observar,
    ...mutaciones,
    toma,
    abrirToma: (p = null) => {
      if (p?.cancelado) return avisar('Este pedido está cancelado: no se puede editar');
      setToma({ abierta: true, pedido: p });
    },
    cerrarToma: () => setToma(t => ({ ...t, abierta: false })),
    viendo,
    verPedido: p => setViendo({ abierto: true, pedido: p }),
    cerrarPedido: () => setViendo(v => ({ ...v, abierto: false })),
    cobro,
    abrirCobro: p => setCobro({ abierto: true, pedido: p }),
    cerrarCobro: () => setCobro(c => ({ ...c, abierto: false })),
  }), [avisar, cobro, datos, error, mutaciones, observar, recargar, toma, viendo]);

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function usePedidos() {
  const c = useContext(Contexto);
  if (!c) throw new Error('usePedidos debe usarse dentro de ProveedorPedidos');
  return c;
}
