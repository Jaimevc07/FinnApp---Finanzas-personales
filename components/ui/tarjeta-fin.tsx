'use client';
// Tarjeta metálica del mes (Inicio): asoma bajo las mini-tarjetas con lo que sobra o falta y con qué sueldo
// se cubre. "Ver el mes" la despliega: lo que entró frente a lo que salió, lo que falta por gastar y lo de
// fuera del plan. El panel inferior se monta encima, por eso lleva relleno abajo en el celular.
import { ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import { useId, useState } from 'react';
import { conSigno, cop, copCorto } from '@/lib/formato';
import { diaSueldo } from '@/lib/meses';
import { cx } from './botones';

export function TarjetaFin({ mes, cobro, ingresosPlan, ingresosReal, egresosReal, porGastar, fueraDelPlan, className }: {
  /** "Nov 2026" */
  mes: string;
  /** "Cobro 30 Oct": con qué sueldo se paga el mes (esquema a mes vencido) */
  cobro: string;
  /** Ingresos del presupuesto del mes */
  ingresosPlan: number;
  /** Lo registrado en movimientos del mes */
  ingresosReal: number;
  egresosReal: number;
  /** Lo que falta por gastar de cada ítem del plan */
  porGastar: number;
  /** Gastos sin ítem del presupuesto o que pasan el tope de su ítem */
  fueraDelPlan: number;
  className?: string;
}) {
  const [abierta, setAbierta] = useState(false);
  const id = useId();
  const balance = ingresosReal - egresosReal;
  const negativo = Math.round(balance) < 0;
  const escala = Math.max(1, ingresosReal, egresosReal);
  const sueldo = diaSueldo(cobro);

  return (
    <div className={cx('metal relative isolate overflow-hidden rounded-[20px] px-[18px] pt-4 pb-16 text-fin-ink lg:pb-5', className)}>
      <div className="relative z-10 flex items-center justify-between gap-3">
        <span className="truncate text-[11px] font-bold uppercase tracking-[0.12em] text-fin-muted">{mes}</span>
        <button type="button" onClick={() => setAbierta(a => !a)} aria-expanded={abierta} aria-controls={id}
          className="foco -my-1.5 inline-flex h-8 shrink-0 items-center rounded-full bg-white/90 px-3 text-[12px] font-bold text-[#0a0a0b] transition hover:bg-white active:scale-[0.96]">
          {abierta ? 'Cerrar' : 'Ver el mes'}
        </button>
      </div>
      <p className="relative z-10 mt-2.5 text-[13px] text-[#c9c9cf]">
        {negativo ? 'Faltan ' : 'Sobran '}
        <b className={cx('font-bold', negativo ? 'text-fin-neg' : 'text-fin-pos')}>{negativo ? '−' : '+'}{copCorto(Math.abs(balance))}</b>
        {' · '}se cubre con el sueldo del {sueldo}
      </p>

      <div id={id} hidden={!abierta} className="relative z-10 mt-4">
        <div className="flex flex-col gap-3">
          <Fila icono={<ArrowDownLeft className="size-3.5" />} etiqueta="Entró" valor={conSigno(ingresosReal, 'ingreso')} tono="text-fin-pos"
            ancho={ingresosReal / escala} barra="bg-fin-pos" nota={`de ${cop(ingresosPlan)} esperados`} />
          <Fila icono={<ArrowUpRight className="size-3.5" />} etiqueta="Salió" valor={conSigno(egresosReal, 'egreso')} tono="text-fin-neg"
            ancho={egresosReal / escala} barra="bg-fin-neg" />
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2 border-t border-white/10 pt-3 text-[11px] text-fin-muted">
          <p className="min-w-0">Falta por gastar<b className="mt-0.5 block truncate text-[13px] font-semibold text-fin-ink tabular-nums">{cop(porGastar)}</b></p>
          <p className="min-w-0">Fuera del plan<b className={cx('mt-0.5 block truncate text-[13px] font-semibold tabular-nums', fueraDelPlan > 0 ? 'text-fin-neg' : 'text-fin-ink')}>{fueraDelPlan > 0 ? `−${cop(fueraDelPlan)}` : cop(0)}</b></p>
        </div>
      </div>
    </div>
  );
}

function Fila({ icono, etiqueta, valor, tono, ancho, barra, nota }: {
  icono: React.ReactNode; etiqueta: string; valor: string; tono: string; ancho: number; barra: string; nota?: string;
}) {
  return (
    <div>
      <p className="flex items-baseline justify-between gap-2">
        <span className="flex items-center gap-1 text-[11px] font-medium text-fin-muted">{icono} {etiqueta}</span>
        <span className="min-w-0 truncate text-right">
          <b className={cx('text-[14px] font-bold tabular-nums', tono)}>{valor}</b>
          {nota && <span className="ml-1.5 text-[10px] text-fin-muted">{nota}</span>}
        </span>
      </p>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-fin-track" aria-hidden>
        {ancho > 0 && <div className={cx('h-full rounded-full', barra)} style={{ width: `${Math.min(1, ancho) * 100}%` }} />}
      </div>
    </div>
  );
}
