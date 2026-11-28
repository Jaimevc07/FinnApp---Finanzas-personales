'use client';
import { ArrowLeftRight, CreditCard, Minus, Plus, ReceiptText } from 'lucide-react';
import { useState } from 'react';
import { ComoVaElMes } from '@/components/como-va-mes';
import { useDatos } from '@/components/proveedor';
import { SelectorPeriodo } from '@/components/selector-periodo';
import { ConDatos } from '@/components/shell';
import { BotonPrimario } from '@/components/ui/botones';
import { AccionesHeroe, BarraDato, BotonHeroe, ChipDato, CifraHeroe, EtiquetaHeroe, FilaChips, TarjetaDato, partirMonto } from '@/components/ui/heroe';
import { FilaMovimiento } from '@/components/ui/datos';
import { EncabezadoPantalla, Tarjeta, Vacio } from '@/components/ui/estructura';
import { Segmentado } from '@/components/ui/segmentado';
import { AvisoMesFuera } from '@/components/aviso-mes';
import { planVsReal, recibidoPorRubro } from '@/lib/calculos';
import { etiquetaMes, mesesFueraDelPlan } from '@/lib/meses';
import { cop, copCorto, delta, fechaLarga, numero } from '@/lib/formato';
import { iconoDe } from '@/lib/iconos';
import { colorCategoria } from '@/lib/colores';
import { etiquetaMedio, type Movimiento } from '@/lib/tipos';
import { quienFue } from '@/lib/miembros';

type Filtro = 'todos' | 'ingreso' | 'egreso';

export default function Movimientos() {
  return (
    <ConDatos>
      <VistaMovimientos />
    </ConDatos>
  );
}

function FiltroTipo({ valor, onChange, className }: { valor: Filtro; onChange: (v: Filtro) => void; className?: string }) {
  return (
    <Segmentado etiqueta="Filtrar" valor={valor} onChange={onChange} className={className}
      opciones={[{ valor: 'todos', etiqueta: 'Todos' }, { valor: 'ingreso', etiqueta: 'Ingresos', tono: 'pos' }, { valor: 'egreso', etiqueta: 'Egresos', tono: 'neg' }]} />
  );
}

function VistaMovimientos() {
  const { estado, periodoId, fila, abrirRegistro, verRecibo, esNegocio, puedeEditar } = useDatos();
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const r = planVsReal(estado, periodoId, fila);
  const lista = r.movs.filter(m => filtro === 'todos' || m.tipo === filtro);
  const conTarjeta = r.movs.filter(m => m.tipo === 'egreso' && m.medio === 'Tarjeta de crédito').reduce((s, m) => s + m.valor, 0);
  const fuera = mesesFueraDelPlan(estado);
  // Si se cumple lo que falta del plan: entra lo que falta por recibir y sale lo que falta por gastar
  const porRecibir = [...recibidoPorRubro(estado, periodoId).values()].reduce((s, x) => s + x.pendiente, 0);
  const quedaria = r.ingresos + porRecibir - r.egresos - r.pendiente;

  const porDia = new Map<string, Movimiento[]>();
  for (const m of lista) porDia.set(m.fecha, [...(porDia.get(m.fecha) ?? []), m]);

  return (
    <>
      <EncabezadoPantalla titulo="Movimientos" subtitulo={esNegocio
        ? <>Lo que entró y salió del negocio · <b className="font-semibold text-ink">ventas y gastos</b></>
        : <>Lo que realmente entró y salió · <b className="font-semibold text-ink">frente al plan</b></>} />

      {fuera.map(f => (
        <div key={f.id} className="mt-4 empty:hidden">
          <AvisoMesFuera
            mesId={f.id}
            tipo="movimientos"
            titulo={f.cantidad === 1
              ? `1 movimiento de ${etiquetaMes(f.id)} no se está contando`
              : `${f.cantidad} movimientos de ${etiquetaMes(f.id)} no se están contando`}
            texto={`${etiquetaMes(f.id)} no está en el plan (${estado.periodos[0]?.etiqueta} – ${estado.periodos.at(-1)?.etiqueta}). Agrégalo para verlos y compararlos con su presupuesto.`}
          />
        </div>
      ))}

      <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start lg:gap-6">
        <div className="flex min-w-0 flex-col gap-5 lg:col-span-5">
          <section className="flex relative flex-col gap-5 lg:grano lg:rounded-3xl lg:bg-surface/70 lg:p-6 lg:shadow-card lg:backdrop-blur-xl">
            <SelectorPeriodo />
            <div className="flex flex-col gap-3">
              <EtiquetaHeroe icono={ArrowLeftRight}>{esNegocio ? 'Queda en' : 'Balance real de'} {fila?.periodo.etiqueta ?? etiquetaMes(periodoId)}</EtiquetaHeroe>
              <CifraHeroe valor={r.ingresos - r.egresos} de={`· ${r.movs.length} ${r.movs.length === 1 ? 'movimiento' : 'movimientos'}`} />
            </div>
            <FilaChips>
              {esNegocio ? (
                <>
                  <ChipDato tono="pos" valor={`+${copCorto(r.ingresos)}`} de=" entró" titulo="Ventas cobradas y otros ingresos del mes" />
                  <ChipDato tono="neg" valor={`−${copCorto(r.egresos)}`} de=" salió" titulo="Gastos del mes" />
                </>
              ) : (
                <>
                  <ChipDato tono="pos" valor={`+${copCorto(r.ingresos)}`} de={fila ? `/${copCorto(fila.ingresos)}` : undefined} titulo="Ingresos reales frente al plan" />
                  <ChipDato tono="neg" valor={`−${copCorto(r.egresos)}`} de={fila ? `/${copCorto(fila.egresos)}` : undefined} titulo="Egresos reales frente al plan" />
                </>
              )}
            </FilaChips>
            {(!esNegocio || puedeEditar) && (
              <AccionesHeroe>
                <BotonHeroe icono={esNegocio ? Minus : Plus} onClick={() => abrirRegistro(null, esNegocio ? 'egreso' : 'ingreso')}>{esNegocio ? 'Gasto' : 'Ingreso'}</BotonHeroe>
                <BotonHeroe variante="secundario" icono={esNegocio ? Plus : Minus} onClick={() => abrirRegistro(null, esNegocio ? 'ingreso' : 'egreso')}>{esNegocio ? 'Otro ingreso' : 'Egreso'}</BotonHeroe>
              </AccionesHeroe>
            )}
            {esNegocio && <p className="text-[12px] text-muted">Las ventas entran solas al cobrar los pedidos: un ingreso por día y por medio de pago.</p>}
          </section>

          {fila && !esNegocio && (
            <div className="grid grid-cols-2 gap-3">
              <TarjetaDato
                titulo="Al cierre del mes"
                color="violeta"
                subtitulo="Si siguen el plan"
                valor={`${Math.round(quedaria) < 0 ? '−' : ''}${partirMonto(copCorto(Math.abs(quedaria)))[0]}`}
                unidad={partirMonto(copCorto(Math.abs(quedaria)))[1]}
                tono={Math.round(quedaria) < 0 ? 'neg' : undefined}
                visual={<BarraDato valor={r.ingresos + porRecibir > 0 ? (r.egresos + r.pendiente) / (r.ingresos + porRecibir) : 0} tono="neg" color={Math.round(quedaria) < 0 ? undefined : 'violeta'} />}
                etiqueta={`Si siguen el plan, al cierre de ${fila.periodo.etiqueta} les ${quedaria < 0 ? 'faltarían' : 'quedarían'} ${numero(Math.abs(quedaria))} pesos`}
              />
              <TarjetaDato
                titulo="Falta por mover"
                color="cielo"
                subtitulo={<><span className="text-pos-text">+{copCorto(porRecibir)}</span> · <span className="text-neg-text">−{copCorto(r.pendiente)}</span></>}
                valor={partirMonto(copCorto(r.pendiente))[0]}
                unidad={partirMonto(copCorto(r.pendiente))[1]}
                visual={<BarraDato valor={r.plan > 0 ? r.enPlan / r.plan : 0} color="cielo" />}
                etiqueta={`Faltan por recibir ${cop(porRecibir)} y por gastar ${cop(r.pendiente)}`}
              />
            </div>
          )}

          {conTarjeta > 0 && !esNegocio && (
            <div className="flex items-start gap-3 rounded-3xl bg-neg-soft p-4">
              <CreditCard className="mt-0.5 size-5 shrink-0 text-neg-text" />
              <p className="text-[13px] text-ink-2">
                <b className="font-semibold text-neg-text">{cop(conTarjeta)} con tarjeta de crédito</b> este mes. El plan es pagar en efectivo o débito
                mientras se liquidan las tarjetas.
              </p>
            </div>
          )}

          {!esNegocio && <ComoVaElMes r={r} mes={fila?.periodo.etiqueta ?? etiquetaMes(periodoId)} />}
        </div>

        <div className="min-w-0 lg:col-span-7">
          <Tarjeta
            sinPadding
            titulo="Historial"
            subtitulo={`${lista.length} ${lista.length === 1 ? 'movimiento' : 'movimientos'}`}
            // En móvil el filtro no cabe al lado del título sin cortar "Ingresos": baja a su propia fila
            accion={<div className="hidden sm:block"><FiltroTipo valor={filtro} onChange={setFiltro} className="w-[264px]" /></div>}
          >
            <div className="-mt-1 px-5 pb-1 sm:hidden">
              <FiltroTipo valor={filtro} onChange={setFiltro} className="w-full" />
            </div>
            <div className="px-3 pb-4 lg:px-4">
              {lista.length === 0 ? (
                <Vacio
                  icono={ReceiptText}
                  titulo="Aún no hay movimientos este mes"
                  texto={esNegocio
                    ? 'Aquí aparecen las ventas cobradas de los pedidos y los gastos que registres (arriendo, insumos, sueldos).'
                    : 'Registren cada salida, domicilio o compra: así encuentran la fuga antes de que se coma el plan.'}
                  accion={<BotonPrimario onClick={() => abrirRegistro()}><Plus /> {esNegocio ? 'Registrar un gasto' : 'Registrar el primero'}</BotonPrimario>}
                />
              ) : (
                [...porDia.entries()].map(([fecha, movs]) => {
                  const neto = movs.reduce((s, m) => s + (m.tipo === 'ingreso' ? m.valor : -m.valor), 0);
                  return (
                    <div key={fecha} className="mt-2">
                      <div className="flex items-center justify-between px-2 py-2 text-[12px]">
                        <span className="font-semibold text-muted">{fechaLarga(fecha)}</span>
                        <span className="text-muted tabular-nums">{delta(neto)}</span>
                      </div>
                      {movs.map(m => (
                        <FilaMovimiento
                          key={m.id}
                          titulo={m.descripcion}
                          subtitulo={[estado.rubros.find(r => r.id === m.rubro_id)?.nombre ?? m.categoria, estado.rubros.find(r => r.id === m.tarjeta_id)?.nombre ?? (esNegocio ? etiquetaMedio(m.medio) : m.medio), quienFue(estado, m.creado_por)].filter(Boolean).join(' · ')}
                          valor={m.valor}
                          tipo={m.tipo}
                          icono={m.tipo === 'egreso' ? iconoDe(m.categoria, estado.categorias) : undefined}
                          color={colorCategoria(m.categoria, estado.categorias)}
                          onClick={() => verRecibo(m.id)}
                        />
                      ))}
                    </div>
                  );
                })
              )}
            </div>
          </Tarjeta>
        </div>
      </div>
    </>
  );
}
