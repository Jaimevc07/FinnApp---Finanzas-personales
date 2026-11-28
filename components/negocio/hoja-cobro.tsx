'use client';
// Cobrar un pedido: cuánto paga ahora (todo o un abono), con qué medio y, si es efectivo, cuánto recibió
// para ver el cambio. El pago se marca a mano; la app no cobra nada por sí sola.
import { Banknote, Check, CreditCard, Smartphone, type LucideIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { cop, numero } from '@/lib/formato';
import { cambio, pagadoPedido, porCobrar, tituloPedido, totalPedido } from '@/lib/pedidos';
import { MEDIOS_NEGOCIO } from '@/lib/tipos';
import { useFinanzas } from '../proveedor';
import { BotonAcento, cx } from '../ui/botones';
import { EntradaDinero } from '../ui/campos';
import { Hoja } from '../ui/hoja';
import { usePedidos } from './pedidos';

export const ICONO_MEDIO_NEGOCIO: Record<string, LucideIcon> = {
  Efectivo: Banknote, 'Débito / transferencia': Smartphone, 'Tarjeta de crédito': CreditCard,
};
const BILLETES = [10_000, 20_000, 50_000, 100_000];

export function HojaCobro() {
  const { avisar } = useFinanzas();
  const { cobro, cerrarCobro, pagar } = usePedidos();
  const p = cobro.pedido;
  const [valor, setValor] = useState(0);
  const [medio, setMedio] = useState<string>(MEDIOS_NEGOCIO[0].valor);
  const [recibido, setRecibido] = useState(0);
  const [enviando, setEnviando] = useState(false);

  const falta = p ? porCobrar(p) : 0;
  const total = p ? totalPedido(p) : 0;
  const pagado = p ? pagadoPedido(p) : 0;

  // Al abrir: por defecto se cobra todo lo que falta, en efectivo
  useEffect(() => {
    if (!cobro.abierto || !p) return;
    setValor(porCobrar(p));
    setMedio(MEDIOS_NEGOCIO[0].valor);
    setRecibido(0);
    setEnviando(false);
    // Solo al abrir (o al cambiar de pedido): un refresco del mismo pedido no debe borrar lo que se escribe
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cobro.abierto, p?.id]);

  const efectivo = medio === 'Efectivo';
  const abono = valor > 0 && valor < falta;
  const pasa = valor > falta;
  const devuelta = cambio(recibido, valor);
  const noAlcanza = efectivo && recibido > 0 && recibido < valor;

  async function confirmar() {
    if (!p || valor <= 0 || pasa) return;
    setEnviando(true);
    try {
      const nuevo = await pagar(p.id, valor, medio);
      cerrarCobro();
      avisar(porCobrar(nuevo) > 0 ? `Abono de ${cop(valor)} al pedido #${nuevo.numero}` : `Pedido #${nuevo.numero} pagado`);
    } catch { /* el aviso con el motivo ya salió */ } finally {
      setEnviando(false);
    }
  }

  return (
    <Hoja abierta={cobro.abierto && !!p} onCerrar={cerrarCobro} titulo="Cobrar" subtitulo={p ? `Pedido ${tituloPedido(p)}` : undefined}
      pie={
        <BotonAcento className="w-full" disabled={enviando || valor <= 0 || pasa} onClick={confirmar}>
          <Check /> {enviando ? 'Guardando…' : abono ? `Registrar abono de ${cop(valor)}` : 'Marcar como pagado'}
        </BotonAcento>
      }>
      {p && (
        <div className="flex flex-col gap-5">
          {/* Lo que falta: el número que manda */}
          <div className="rounded-3xl bg-surface-2 p-5 text-center">
            <p className="text-[13px] font-medium text-muted">Falta por cobrar</p>
            <p className="mt-1 text-[40px] leading-none font-extrabold tracking-[-0.03em]">
              <span className="mr-1 align-top text-[0.55em] leading-[1.3]">$</span>{numero(falta)}
            </p>
            <p className="mt-2 text-[12px] text-muted">
              Total {cop(total)}{pagado > 0 && <> · ya pagó <b className="font-semibold text-pos-text">{cop(pagado)}</b></>}
            </p>
          </div>

          <div>
            <p className="mb-1.5 pl-1 text-[12px] font-semibold text-muted">Cuánto paga ahora</p>
            <EntradaDinero grande limpiable valor={valor} onValor={setValor} aria-label="Cuánto paga ahora" placeholder="0" />
            <div className="mt-2 flex flex-wrap gap-2">
              <Atajo activo={valor === falta} onClick={() => setValor(falta)}>Todo · {cop(falta)}</Atajo>
              {falta >= 2000 && <Atajo activo={valor === Math.round(falta / 2)} onClick={() => setValor(Math.round(falta / 2))}>La mitad</Atajo>}
            </div>
            {pasa && <p role="alert" className="mt-2 text-[12px] font-semibold text-neg-text">Es más de lo que falta ({cop(falta)}).</p>}
            {abono && <p className="mt-2 text-[12px] text-muted">Queda como abono: seguirán faltando <b className="font-semibold text-ink-2">{cop(falta - valor)}</b>.</p>}
          </div>

          <div>
            <p className="mb-1.5 pl-1 text-[12px] font-semibold text-muted">Cómo pagó</p>
            <div role="radiogroup" aria-label="Medio de pago" className="grid grid-cols-3 gap-2">
              {MEDIOS_NEGOCIO.map(m => {
                const on = medio === m.valor;
                const Icono = ICONO_MEDIO_NEGOCIO[m.valor] ?? Banknote;
                return (
                  <button key={m.valor} type="button" role="radio" aria-checked={on} onClick={() => setMedio(m.valor)}
                    className={cx('foco flex min-h-[76px] min-w-0 flex-col items-center justify-center gap-1.5 rounded-2xl px-1 text-[13px] font-semibold transition active:scale-[0.97]',
                      on ? 'bg-accent-soft text-ink ring-2 ring-accent' : 'bg-surface-2 text-ink-2 hover:bg-surface-3')}>
                    <Icono className={cx('size-[22px]', on && 'text-accent-strong')} strokeWidth={1.9} />
                    <span className="max-w-full truncate">{m.etiqueta}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {efectivo && (
            <div>
              <p className="mb-1.5 pl-1 text-[12px] font-semibold text-muted">Con cuánto pagó (opcional, para saber el cambio)</p>
              <EntradaDinero limpiable valor={recibido} onValor={setRecibido} aria-label="Con cuánto pagó" placeholder="0" />
              <div className="mt-2 flex flex-wrap gap-2">
                {BILLETES.filter(b => b >= valor).map(b => <Atajo key={b} activo={recibido === b} onClick={() => setRecibido(b)}>{cop(b)}</Atajo>)}
              </div>
              {recibido > 0 && (
                <p role="status" className={cx('mt-3 flex items-center justify-between gap-3 rounded-2xl p-4 text-[14px]', noAlcanza ? 'bg-warn-soft' : 'bg-pos-soft')}>
                  <span className="font-semibold text-ink-2">{noAlcanza ? 'No alcanza: faltan' : 'Cambio'}</span>
                  <span className={cx('text-[22px] leading-none font-extrabold tracking-tight tabular-nums', noAlcanza ? 'text-warn-text' : 'text-pos-text')}>
                    {cop(noAlcanza ? valor - recibido : devuelta)}
                  </span>
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </Hoja>
  );
}

function Atajo({ activo, onClick, children }: { activo: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={activo}
      className={cx('foco inline-flex h-10 items-center rounded-full px-3.5 text-[13px] font-semibold tabular-nums transition active:scale-[0.97]',
        activo ? 'bg-accent-soft text-accent-strong ring-2 ring-accent' : 'bg-surface-2 text-ink-2 hover:bg-surface-3')}>
      {children}
    </button>
  );
}
