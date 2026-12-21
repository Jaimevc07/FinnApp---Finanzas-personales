'use client';
// Categorías de un negocio (en Ajustes, porque un negocio no tiene pantalla de Presupuesto): lo mínimo para
// registrar gastos e ingresos en Movimientos. Cada gasto es fijo (arriendo, sueldos) o variable (insumos):
// con eso las métricas separan los gastos fijos de los variables. "Ventas" está protegida.
import { Lock, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { colorCategoria } from '@/lib/colores';
import { iconoCategoria } from '@/lib/iconos';
import { NOMBRE_CATEGORIA_VENTAS, type Categoria } from '@/lib/tipos';
import { useDatos } from '../proveedor';
import { BotonAcento, BotonSecundario, PastillaSuave } from '../ui/botones';
import { Campo, Entrada } from '../ui/campos';
import { Insignia } from '../ui/datos';
import { Tarjeta } from '../ui/estructura';
import { Hoja } from '../ui/hoja';
import { Segmentado } from '../ui/segmentado';
import { SelectorIcono } from '../ui/selector-icono';

type Clase = 'ingreso' | 'gasto';
type Control = 'Fijo' | 'Flexible';
type Borrador = { id?: number; nombre: string; clase: Clase; control: Control; icono: string | null };
const VACIO: Borrador = { nombre: '', clase: 'gasto', control: 'Flexible', icono: null };
const esFijo = (c: Categoria) => c.control === 'Fijo';

export function TarjetaCategoriasNegocio({ plana }: { plana?: boolean } = {}) {
  const { estado, puedeEditar, guardarCategoria, borrarCategoria, avisar } = useDatos();
  const [hoja, setHoja] = useState<{ abierta: boolean; b: Borrador }>({ abierta: false, b: VACIO });
  const [ocupado, setOcupado] = useState(false);
  const b = hoja.b;
  const setB = (c: Partial<Borrador>) => setHoja(h => ({ ...h, b: { ...h.b, ...c } }));
  const cerrar = () => setHoja(h => ({ ...h, abierta: false }));

  const esVentas = b.id !== undefined && estado.categorias.find(c => c.id === b.id)?.nombre === NOMBRE_CATEGORIA_VENTAS;
  const original = estado.categorias.find(c => c.id === b.id);
  const conMovimientos = !!original && estado.movimientos.some(m => m.categoria === original.nombre);

  const editar = (c: Categoria) => setHoja({
    abierta: true,
    b: { id: c.id, nombre: c.nombre, clase: c.seccion === 'ingreso' ? 'ingreso' : 'gasto', control: esFijo(c) ? 'Fijo' : 'Flexible', icono: c.icono },
  });

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    if (!b.nombre.trim()) return avisar('Escribe el nombre de la categoría');
    setOcupado(true);
    const control = b.clase === 'gasto' ? b.control : null;
    await guardarCategoria(b.id
      ? { id: b.id, ...(esVentas ? {} : { nombre: b.nombre.trim() }), control, icono: b.icono }
      : { nombre: b.nombre.trim(), seccion: b.clase === 'ingreso' ? 'ingreso' : 'operativo', control, icono: b.icono })
      .then(() => { cerrar(); avisar(b.id ? 'Categoría actualizada' : 'Categoría creada'); }).catch(() => {});
    setOcupado(false);
  }

  async function borrar() {
    if (!b.id || !confirm(`¿Borrar la categoría «${b.nombre}»?`)) return;
    setOcupado(true);
    await borrarCategoria(b.id).then(() => { cerrar(); avisar('Categoría borrada'); }).catch(() => {});
    setOcupado(false);
  }

  return (
    <Tarjeta plana={plana} sinPadding titulo="Categorías de gastos e ingresos" subtitulo="Para registrar en Movimientos lo que entra y sale del negocio"
      accion={puedeEditar ? <PastillaSuave icono={Plus} onClick={() => setHoja({ abierta: true, b: VACIO })}>Agregar</PastillaSuave> : undefined}>
      <ul className={plana ? '-mx-1' : 'px-3 pb-3 lg:px-4'}>
        {estado.categorias.map(c => {
          const Icono = iconoCategoria(c);
          const ingreso = c.seccion === 'ingreso';
          return (
            <li key={c.id}>
              <button type="button" onClick={() => editar(c)} disabled={!puedeEditar}
                className="foco flex w-full items-center gap-3 rounded-2xl px-2 py-2.5 text-left transition hover:bg-surface-2 disabled:pointer-events-none">
                <span data-cat={ingreso ? undefined : colorCategoria(c.nombre, estado.categorias)}
                  className={ingreso ? 'grid size-11 shrink-0 place-items-center rounded-2xl bg-pos-soft text-pos-text' : 'grid size-11 shrink-0 place-items-center rounded-2xl'}>
                  <Icono className="size-5" strokeWidth={1.9} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-semibold">{c.nombre}</span>
                  <span className="mt-1 flex flex-wrap gap-1.5">
                    {ingreso ? <Insignia tono="pos">Ingreso</Insignia> : <Insignia>{esFijo(c) ? 'Gasto fijo' : 'Gasto variable'}</Insignia>}
                    {c.nombre === NOMBRE_CATEGORIA_VENTAS && <Insignia><Lock className="size-3" /> De los pedidos</Insignia>}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="px-5 pb-5 text-[12px] text-muted lg:px-6">
        <b className="font-semibold text-ink-2">Fijo</b>: se paga igual venda mucho o poco (arriendo, sueldos). <b className="font-semibold text-ink-2">Variable</b>: sube y baja con las ventas (insumos).
      </p>

      <Hoja abierta={hoja.abierta} onCerrar={cerrar} titulo={b.id ? 'Editar categoría' : 'Nueva categoría'}
        pie={
          <div className="flex gap-2">
            {b.id && !esVentas && !conMovimientos && (
              <BotonSecundario className="px-4 text-neg-text" aria-label="Borrar categoría" title="Borrar categoría" disabled={ocupado} onClick={borrar}><Trash2 /></BotonSecundario>
            )}
            <BotonAcento type="submit" form="form-categoria-negocio" className="flex-1" disabled={ocupado}>{ocupado ? 'Guardando…' : 'Guardar'}</BotonAcento>
          </div>
        }>
        <form id="form-categoria-negocio" onSubmit={guardar} className="flex flex-col gap-4">
          <Campo etiqueta="Nombre" htmlFor="cn-nombre" ayuda={esVentas ? 'Aquí entran solas las ventas cobradas de los pedidos: no se puede renombrar ni borrar.' : undefined}>
            <Entrada id="cn-nombre" value={b.nombre} onChange={e => setB({ nombre: e.target.value })} maxLength={80} autoFocus={!b.id} disabled={esVentas} placeholder="Ej: Publicidad, Domicilios" />
          </Campo>
          {!b.id && (
            <div>
              <p className="mb-1.5 pl-1 text-[12px] font-semibold text-muted">Qué es</p>
              <Segmentado etiqueta="Ingreso o gasto" valor={b.clase} onChange={clase => setB({ clase })}
                opciones={[{ valor: 'gasto', etiqueta: 'Gasto' }, { valor: 'ingreso', etiqueta: 'Ingreso' }]} />
            </div>
          )}
          {b.clase === 'gasto' && (
            <div>
              <p className="mb-1.5 pl-1 text-[12px] font-semibold text-muted">Tipo de gasto</p>
              <Segmentado etiqueta="Fijo o variable" valor={b.control} onChange={control => setB({ control })}
                opciones={[{ valor: 'Fijo', etiqueta: 'Fijo' }, { valor: 'Flexible', etiqueta: 'Variable' }]} />
            </div>
          )}
          <SelectorIcono valor={b.icono} onCambio={icono => setB({ icono })} nombre={b.nombre} respaldo="package" />
          {b.id && !esVentas && conMovimientos && <p className="text-[12px] text-muted">Tiene movimientos registrados: se puede renombrar, pero no borrar.</p>}
        </form>
      </Hoja>
    </Tarjeta>
  );
}
