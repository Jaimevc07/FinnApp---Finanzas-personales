'use client';
// Productos del negocio: lo que se vende, con su precio, su grupo y si hoy está disponible.
// Cambiar un precio no toca las ventas pasadas (cada pedido guarda el precio con que se vendió).
import { Archive, ArchiveRestore, Package, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { EstadoConexion } from '@/components/navegacion';
import { usePedidos } from '@/components/negocio/pedidos';
import { useDatos } from '@/components/proveedor';
import { ConDatos } from '@/components/shell';
import { BotonAcento, BotonPrimario, BotonSecundario, PastillaSuave, cx } from '@/components/ui/botones';
import { Campo, Entrada, EntradaDinero } from '@/components/ui/campos';
import { EncabezadoPantalla, Tarjeta, Vacio } from '@/components/ui/estructura';
import { AccionesHeroe, BotonHeroe, ChipDato, CifraHeroe, EtiquetaHeroe, FilaChips } from '@/components/ui/heroe';
import { Hoja } from '@/components/ui/hoja';
import { Interruptor } from '@/components/ui/interruptor';
import { SelectorIcono } from '@/components/ui/selector-icono';
import { colorCategoria } from '@/lib/colores';
import { cop } from '@/lib/formato';
import { resolverIcono } from '@/lib/iconos';
import type { Producto } from '@/lib/tipos';

export default function Productos() {
  return (
    <ConDatos>
      <VistaProductos />
    </ConDatos>
  );
}

type Borrador = { id?: number; nombre: string; precio: number; grupo: string; icono: string | null };
const VACIO: Borrador = { nombre: '', precio: 0, grupo: '', icono: null };

function VistaProductos() {
  const { estado, puedeEditar, guardarProducto, quitarProducto, avisar } = useDatos();
  const { abrirToma } = usePedidos();
  const [hoja, setHoja] = useState<{ abierta: boolean; b: Borrador }>({ abierta: false, b: VACIO });
  const [verArchivados, setVerArchivados] = useState(false);
  const [ocupado, setOcupado] = useState(false);

  const vigentes = useMemo(() => estado.productos.filter(p => !p.archivado), [estado.productos]);
  const archivados = estado.productos.filter(p => p.archivado);
  const disponibles = vigentes.filter(p => p.activo).length;
  const grupos = useMemo(() => {
    const mapa = new Map<string, Producto[]>();
    for (const p of vigentes) mapa.set(p.grupo || 'Otros', [...(mapa.get(p.grupo || 'Otros') ?? []), p]);
    return [...mapa.entries()];
  }, [vigentes]);
  const nombresGrupo = grupos.map(([nombre]) => ({ nombre }));
  const gruposUsados = [...new Set(vigentes.map(p => p.grupo).filter(Boolean))];

  const nuevo = (grupo = '') => setHoja({ abierta: true, b: { ...VACIO, grupo } });
  const editar = (p: Producto) => setHoja({ abierta: true, b: { id: p.id, nombre: p.nombre, precio: p.precio, grupo: p.grupo, icono: p.icono } });
  const cerrar = () => setHoja(h => ({ ...h, abierta: false }));
  const b = hoja.b;
  const setB = (c: Partial<Borrador>) => setHoja(h => ({ ...h, b: { ...h.b, ...c } }));

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    if (!b.nombre.trim()) return avisar('Escribe el nombre del producto');
    setOcupado(true);
    await guardarProducto({ id: b.id, nombre: b.nombre.trim(), precio: b.precio, grupo: b.grupo.trim(), icono: b.icono })
      .then(() => { cerrar(); avisar(b.id ? 'Producto actualizado' : 'Producto creado'); }).catch(() => {});
    setOcupado(false);
  }

  async function quitar() {
    if (!b.id || !confirm(`¿Quitar «${b.nombre}»? Si ya se vendió queda archivado (las ventas lo siguen mostrando); si no, se borra.`)) return;
    setOcupado(true);
    await quitarProducto(b.id).then(() => { cerrar(); avisar('Producto quitado'); }).catch(() => {});
    setOcupado(false);
  }

  return (
    <>
      <EncabezadoPantalla titulo="Productos" subtitulo={<>Lo que vendes · <b className="font-semibold text-ink">con su precio</b></>} derecha={<span className="hidden sm:block"><EstadoConexion /></span>} />

      <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start lg:gap-6">
        <div className="flex min-w-0 flex-col gap-4 lg:col-span-5">
          <section className="relative flex flex-col gap-5 lg:grano lg:rounded-3xl lg:bg-surface/70 lg:p-6 lg:shadow-card lg:backdrop-blur-xl">
            <div className="flex flex-col gap-3">
              <EtiquetaHeroe icono={Package}>Productos para vender</EtiquetaHeroe>
              <CifraHeroe sinMoneda valor={vigentes.length} de={vigentes.length === 1 ? 'producto' : 'productos'} etiqueta={`${vigentes.length} productos, ${disponibles} disponibles hoy`} />
            </div>
            <FilaChips>
              <ChipDato tono="pos" valor={disponibles} de={disponibles === 1 ? ' disponible hoy' : ' disponibles hoy'} />
              {vigentes.length - disponibles > 0 && <ChipDato tono="muted" valor={vigentes.length - disponibles} de=" sin vender hoy" titulo="Apagados: no aparecen al tomar un pedido" />}
              <ChipDato tono="accent" valor={grupos.length} de={grupos.length === 1 ? ' grupo' : ' grupos'} />
            </FilaChips>
            {puedeEditar && (
              <AccionesHeroe>
                <BotonHeroe icono={Plus} onClick={() => nuevo()}>Nuevo producto</BotonHeroe>
                <BotonHeroe variante="secundario" onClick={() => abrirToma()} disabled={!disponibles}>Tomar pedido</BotonHeroe>
              </AccionesHeroe>
            )}
          </section>
          <p className="rounded-3xl bg-surface p-4 text-[13px] text-ink-2 shadow-card">
            Apaga <b className="font-semibold text-ink">Disponible</b> cuando algo se acabe: deja de salir al tomar pedidos y lo vuelves a encender cuando haya.
            Cambiar un precio no cambia los pedidos que ya se hicieron.
          </p>
        </div>

        <div className="flex min-w-0 flex-col gap-5 lg:col-span-7">
          {vigentes.length === 0 ? (
            <Tarjeta>
              <Vacio icono={Package} titulo="Aún no hay productos"
                texto="Crea lo que vendes con su precio y, si quieres, agrúpalo (Bebidas, Perros, Combos). Así tomar un pedido es solo tocar."
                accion={puedeEditar ? <BotonPrimario onClick={() => nuevo()}><Plus /> Crear el primero</BotonPrimario> : undefined} />
            </Tarjeta>
          ) : grupos.map(([grupo, lista]) => (
            <Tarjeta key={grupo} sinPadding titulo={grupo} subtitulo={`${lista.length} ${lista.length === 1 ? 'producto' : 'productos'}`}
              accion={puedeEditar ? <PastillaSuave icono={Plus} onClick={() => nuevo(grupo === 'Otros' ? '' : grupo)}>Agregar</PastillaSuave> : undefined}>
              <ul className="px-3 pb-3 lg:px-4">
                {lista.map(p => {
                  const Icono = resolverIcono(p.icono, p.nombre, 'utensils');
                  return (
                    <li key={p.id} className="flex items-center gap-1">
                      <button type="button" onClick={() => editar(p)} aria-label={`Editar ${p.nombre}, ${cop(p.precio)}`}
                        className="foco flex min-w-0 flex-1 items-center gap-3 rounded-2xl px-2 py-2.5 text-left transition hover:bg-surface-2">
                        <span data-cat={colorCategoria(grupo, nombresGrupo)} className={cx('grid size-11 shrink-0 place-items-center rounded-2xl', !p.activo && 'opacity-40')}>
                          <Icono className="size-5" strokeWidth={1.9} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className={cx('block truncate text-[14px] font-semibold', !p.activo && 'text-muted')}>{p.nombre}</span>
                          <span className="block text-[12px] text-muted">{p.activo ? 'Disponible' : 'No disponible hoy'}</span>
                        </span>
                        <span className={cx('shrink-0 text-[14px] font-bold tabular-nums', !p.activo && 'text-muted')}>{cop(p.precio)}</span>
                      </button>
                      <Interruptor activo={p.activo} disabled={!puedeEditar} etiqueta={`Disponible: ${p.nombre}`}
                        onCambio={v => guardarProducto({ id: p.id, activo: v }).catch(() => {})} />
                    </li>
                  );
                })}
              </ul>
            </Tarjeta>
          ))}

          {puedeEditar && vigentes.length > 0 && (
            <button type="button" onClick={() => nuevo()}
              className="foco flex h-14 items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-line text-[14px] font-semibold text-ink-2 transition hover:border-accent hover:text-ink">
              <Plus className="size-[18px]" strokeWidth={2.2} /> Nuevo producto
            </button>
          )}

          {archivados.length > 0 && (
            <div>
              <button type="button" onClick={() => setVerArchivados(v => !v)} aria-expanded={verArchivados}
                className="foco inline-flex h-11 items-center gap-2 rounded-full px-3 text-[13px] font-semibold text-ink-2 transition hover:bg-surface-2">
                <Archive className="size-4" /> {verArchivados ? 'Ocultar' : 'Ver'} {archivados.length} {archivados.length === 1 ? 'archivado' : 'archivados'}
              </button>
              {verArchivados && (
                <ul className="mt-2 flex flex-col rounded-3xl bg-surface p-3 shadow-card">
                  {archivados.map(p => (
                    <li key={p.id} className="flex min-h-12 items-center gap-3 px-2">
                      <span className="min-w-0 flex-1 truncate text-[14px] text-ink-2">{p.nombre} <span className="text-muted tabular-nums">· {cop(p.precio)}</span></span>
                      {puedeEditar && (
                        <PastillaSuave tono="neutro" icono={ArchiveRestore} onClick={() => guardarProducto({ id: p.id, archivado: false, activo: true }).then(() => avisar('Producto restaurado')).catch(() => {})}>
                          Restaurar
                        </PastillaSuave>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>

      <Hoja abierta={hoja.abierta} onCerrar={cerrar} titulo={b.id ? 'Editar producto' : 'Nuevo producto'}
        pie={
          <div className="flex gap-2">
            {b.id && (
              <BotonSecundario className="px-4 text-neg-text" aria-label="Quitar producto" title="Quitar producto" disabled={ocupado} onClick={quitar}>
                <Trash2 />
              </BotonSecundario>
            )}
            <BotonAcento type="submit" form="form-producto" className="flex-1" disabled={ocupado}>{ocupado ? 'Guardando…' : 'Guardar'}</BotonAcento>
          </div>
        }>
        <form id="form-producto" onSubmit={guardar} className="flex flex-col gap-4">
          <Campo etiqueta="Nombre" htmlFor="pr-nombre">
            <Entrada id="pr-nombre" value={b.nombre} onChange={e => setB({ nombre: e.target.value })} maxLength={80} autoFocus={!b.id} placeholder="Ej: Perro sencillo" />
          </Campo>
          <div className="flex flex-col gap-1.5">
            <span className="pl-1 text-[12px] font-semibold text-muted">Precio</span>
            <EntradaDinero grande valor={b.precio} onValor={v => setB({ precio: v })} aria-label="Precio" placeholder="0" />
          </div>
          <div>
            <Campo etiqueta="Grupo (opcional)" htmlFor="pr-grupo">
              <Entrada id="pr-grupo" value={b.grupo} onChange={e => setB({ grupo: e.target.value })} maxLength={40} placeholder="Ej: Bebidas, Perros, Combos" />
            </Campo>
            {gruposUsados.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Grupos que ya usas">
                {gruposUsados.map(g => (
                  <button key={g} type="button" aria-pressed={b.grupo === g} onClick={() => setB({ grupo: g })}
                    className={cx('foco h-10 rounded-full px-3.5 text-[13px] font-semibold transition active:scale-[0.97]',
                      b.grupo === g ? 'bg-accent-soft text-accent-strong ring-2 ring-accent' : 'bg-surface-2 text-ink-2 hover:bg-surface-3')}>
                    {g}
                  </button>
                ))}
              </div>
            )}
          </div>
          <SelectorIcono valor={b.icono} onCambio={icono => setB({ icono })} nombre={b.nombre} respaldo="utensils" />
        </form>
      </Hoja>
    </>
  );
}
