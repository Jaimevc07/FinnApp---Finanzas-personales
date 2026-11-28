'use client';
// Carta por QR: el dueño sube su carta (imágenes o PDF), la app le da una dirección pública y códigos QR
// para imprimir. La carta es solo para mirar: el cliente no pide ni paga desde ahí.
import { ArrowLeft, ArrowRight, Check, CircleAlert, Copy, Download, ExternalLink, ImagePlus, Printer, QrCode, RefreshCw, Trash2, Upload } from 'lucide-react';
import QRCode from 'qrcode';
import { useCallback, useEffect, useRef, useState } from 'react';
import { EstadoConexion } from '@/components/navegacion';
import { useDatos } from '@/components/proveedor';
import { BotonPrimario, PastillaSuave, cx } from '@/components/ui/botones';
import { Campo, Entrada } from '@/components/ui/campos';
import { EncabezadoPantalla, Esqueleto, Tarjeta, Vacio } from '@/components/ui/estructura';
import { AccionesHeroe, BotonHeroe, ChipDato, CifraHeroe, EtiquetaHeroe, FilaChips } from '@/components/ui/heroe';
import { Interruptor } from '@/components/ui/interruptor';
import { MAX_PAGINAS_CARTA, subirCarta } from '@/lib/carta-cliente';
import type { GestionCarta, QrCarta } from '@/lib/tipos';

const ACEPTA = 'image/jpeg,image/png,image/webp,application/pdf,.pdf';
const NOMBRES_QR = ['Mesas', 'Mostrador', 'Vitrina', 'Instagram'];

/** Dirección que va dentro de los QR: la definitiva de la app si está configurada; si no, la actual. */
function direccionBase() {
  const fija = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, '');
  if (fija) return { base: fija, fija: true, temporal: false };
  const { origin, hostname } = window.location;
  // localhost, una IP de la red o una vista previa de Vercel: un QR impreso con esto dejaría de servir
  const temporal = /^(localhost|127\.|10\.|192\.168\.|\[)/.test(hostname) || /(-git-|-[a-z0-9]{9}-).*\.vercel\.app$/.test(hostname);
  return { base: origin, fija: false, temporal };
}

const escapar = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export function PantallaCarta() {
  const { estado, puedeEditar, pedir, avisar } = useDatos();
  const [g, setG] = useState<GestionCarta | null>(null);
  const [error, setError] = useState('');
  const [avance, setAvance] = useState<string | null>(null);
  const [dir, setDir] = useState<{ base: string; fija: boolean; temporal: boolean } | null>(null);
  const [slug, setSlug] = useState('');
  const [titulo, setTitulo] = useState('');
  const [nuevoQr, setNuevoQr] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const entrada = useRef<HTMLInputElement>(null);
  const reemplazar = useRef(false);

  const poner = useCallback((d: GestionCarta) => {
    setG(d);
    setSlug(d.carta?.slug ?? '');
    setTitulo(d.carta?.titulo ?? '');
  }, []);

  useEffect(() => {
    setDir(direccionBase());
    pedir<GestionCarta>('GET', 'carta', undefined, true).then(poner)
      .catch(e => setError(e instanceof TypeError ? 'Sin conexión: no se pudo cargar la carta' : e instanceof Error ? e.message : 'No se pudo cargar la carta'));
  }, [pedir, poner]);

  /** Llama a la API de la carta y deja lo que devuelve; avisa si falla. */
  const cambiar = async (metodo: string, url: string, body?: unknown, listo?: string) => {
    setOcupado(true);
    try {
      poner(await pedir<GestionCarta>(metodo, url, body));
      if (listo) avisar(listo);
      return true;
    } catch {
      return false;
    } finally {
      setOcupado(false);
    }
  };

  const elegir = (sustituir: boolean) => {
    if (sustituir && g?.paginas.length && !confirm('Reemplazar la carta quita las páginas actuales y pone las nuevas. Los QR siguen sirviendo. ¿Continuar?')) return;
    reemplazar.current = sustituir;
    entrada.current?.click();
  };

  async function alElegir(e: React.ChangeEvent<HTMLInputElement>) {
    const archivos = [...(e.target.files ?? [])];
    e.target.value = '';
    if (!archivos.length || !g) return;
    setError('');
    setAvance('Preparando…');
    try {
      const cupo = MAX_PAGINAS_CARTA - (reemplazar.current ? 0 : g.paginas.length);
      if (cupo <= 0) throw new Error(`La carta ya tiene ${MAX_PAGINAS_CARTA} páginas: quita alguna o reemplázala.`);
      poner(await subirCarta(archivos, pedir, { reemplazar: reemplazar.current, cupo, avance: setAvance }));
      avisar('Carta actualizada');
    } catch (err) {
      setError(err instanceof TypeError ? 'Sin conexión: la carta no se subió' : err instanceof Error ? err.message : 'No se pudo subir la carta');
    } finally {
      setAvance(null);
    }
  }

  const mover = (i: number, d: -1 | 1) => {
    if (!g) return;
    const orden = g.paginas.map(p => p.id);
    [orden[i], orden[i + d]] = [orden[i + d], orden[i]];
    cambiar('PATCH', 'carta/paginas', { orden });
  };

  const nombre = estado.cuaderno?.nombre ?? estado.config.hogar;
  const publica = g?.carta && dir ? `${dir.base}/carta/${g.carta.slug}` : '';
  const hoy = g?.qrs.reduce((s, q) => s + q.hoy, 0) ?? 0;
  const total = g?.qrs.reduce((s, q) => s + q.total, 0) ?? 0;
  const hayCarta = !!g?.paginas.length;

  return (
    <>
      <EncabezadoPantalla titulo="Carta por QR" subtitulo={<>Tu carta en el celular del cliente · <b className="font-semibold text-ink">solo para mirar</b></>} derecha={<span className="hidden sm:block"><EstadoConexion /></span>} />
      <input ref={entrada} type="file" multiple accept={ACEPTA} className="hidden" onChange={alElegir} />

      <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start lg:gap-6">
        <div className="flex min-w-0 flex-col gap-4 lg:col-span-5">
          <section className="relative flex flex-col gap-5 lg:grano lg:rounded-3xl lg:bg-surface/70 lg:p-6 lg:shadow-card lg:backdrop-blur-xl">
            <div className="flex flex-col gap-3">
              <EtiquetaHeroe icono={QrCode}>Escaneos de hoy</EtiquetaHeroe>
              {g ? <CifraHeroe sinMoneda valor={hoy} de={`/ ${total} en total`} etiqueta={`${hoy} escaneos hoy, ${total} en total`} /> : <Esqueleto className="h-[58px] w-1/2" />}
              <p className="text-[13px] text-muted">Cada vez que alguien abre la carta con uno de tus códigos QR.</p>
            </div>
            {g && (
              <FilaChips>
                <ChipDato tono="ink" valor={g.paginas.length} de={g.paginas.length === 1 ? ' página' : ' páginas'} />
                <ChipDato tono="accent" valor={g.qrs.length} de={g.qrs.length === 1 ? ' código QR' : ' códigos QR'} />
                {g.carta && <ChipDato tono={g.carta.publicada && hayCarta ? 'pos' : 'muted'} valor={g.carta.publicada && hayCarta ? 'Publicada' : 'Oculta'} />}
              </FilaChips>
            )}
            {g && (hayCarta ? (
              <AccionesHeroe>
                <BotonHeroe icono={ExternalLink} onClick={() => window.open(publica, '_blank', 'noopener')}>Ver la carta</BotonHeroe>
                {puedeEditar && <BotonHeroe variante="secundario" icono={RefreshCw} onClick={() => elegir(true)} disabled={!!avance}>Reemplazar</BotonHeroe>}
              </AccionesHeroe>
            ) : puedeEditar && (
              <AccionesHeroe><BotonHeroe icono={Upload} onClick={() => elegir(false)} disabled={!!avance}>Subir la carta</BotonHeroe></AccionesHeroe>
            ))}
          </section>

          {avance && (
            <p role="status" className="flex items-center gap-3 rounded-3xl bg-accent-soft p-4 text-[14px] font-semibold text-ink">
              <RefreshCw className="size-5 shrink-0 animate-spin text-accent-strong motion-reduce:animate-none" /> {avance}
            </p>
          )}
          {error && (
            <p role="alert" className="flex items-start gap-2 rounded-3xl bg-neg-soft p-4 text-[13px] font-semibold text-neg-text">
              <CircleAlert className="mt-0.5 size-4 shrink-0" /> {error}
            </p>
          )}

          {g?.carta && (
            <Tarjeta titulo="Enlace de la carta" subtitulo="Es el que abren los QR. También lo puedes pegar en WhatsApp o Instagram.">
              <div className="flex items-center gap-2 rounded-2xl bg-surface-2 py-2 pr-2 pl-4">
                <p className="min-w-0 flex-1 truncate text-[13px] font-semibold" title={publica}>{publica.replace(/^https?:\/\//, '')}</p>
                <PastillaSuave tono="neutro" className="bg-surface!" icono={Copy}
                  onClick={() => navigator.clipboard.writeText(publica).then(() => avisar('Enlace copiado')).catch(() => avisar('No se pudo copiar: selecciónalo a mano'))}>
                  Copiar
                </PastillaSuave>
              </div>

              <div className="mt-4 flex items-center gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-semibold">Publicada</p>
                  <p className="text-[12px] text-muted">{g.carta.publicada ? 'Cualquiera con el enlace o el QR la puede ver.' : 'Oculta: quien escanee verá «Esta carta no está disponible».'}</p>
                </div>
                <Interruptor activo={g.carta.publicada} disabled={!puedeEditar || ocupado} etiqueta="Carta publicada"
                  onCambio={v => cambiar('PATCH', 'carta', { publicada: v }, v ? 'Carta publicada' : 'Carta oculta')} />
              </div>

              {puedeEditar && (
                <form className="mt-4 flex flex-col gap-3 border-t border-line pt-4"
                  onSubmit={e => { e.preventDefault(); cambiar('PATCH', 'carta', { titulo, slug }, 'Guardado'); }}>
                  <Campo etiqueta="Nombre que ve el cliente" htmlFor="ca-titulo">
                    <Entrada id="ca-titulo" value={titulo} onChange={e => setTitulo(e.target.value)} maxLength={80} placeholder={nombre} />
                  </Campo>
                  <Campo etiqueta="Dirección (letras, números y guiones)" htmlFor="ca-slug"
                    ayuda="Si la cambias, los QR que ya imprimiste siguen sirviendo; un enlace que hayas compartido antes, no.">
                    <Entrada id="ca-slug" value={slug} maxLength={40} autoCapitalize="none" autoCorrect="off" spellCheck={false}
                      onChange={e => setSlug(e.target.value.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9-]+/g, '-'))} />
                  </Campo>
                  <BotonPrimario type="submit" className="self-start" disabled={ocupado || (titulo === g.carta.titulo && slug === g.carta.slug)}>Guardar</BotonPrimario>
                </form>
              )}
            </Tarjeta>
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-5 lg:col-span-7">
          {!g && !error && <Esqueleto className="h-64" />}

          {g && (
            <Tarjeta titulo="Páginas de la carta"
              subtitulo={hayCarta ? 'Así las ve el cliente, una debajo de otra' : 'Una foto o un PDF de tu carta'}
              accion={puedeEditar && hayCarta && g.paginas.length < MAX_PAGINAS_CARTA
                ? <PastillaSuave icono={ImagePlus} onClick={() => elegir(false)} disabled={!!avance}>Agregar</PastillaSuave> : undefined}>
              {!hayCarta ? (
                <Vacio icono={ImagePlus} titulo="Aún no has subido tu carta"
                  texto="Sube fotos (JPG, PNG) o el PDF de tu carta. El cliente escanea el QR y la ve en su celular, sin instalar nada."
                  accion={puedeEditar ? <BotonPrimario onClick={() => elegir(false)} disabled={!!avance}><Upload /> Subir carta (imágenes o PDF)</BotonPrimario> : undefined} />
              ) : (
                <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {g.paginas.map((p, i) => (
                    <li key={p.id} className="overflow-hidden rounded-2xl bg-surface-2">
                      <div className="relative aspect-[3/4]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={p.url} alt={`Página ${i + 1} de la carta`} loading="lazy" className="size-full object-cover object-top" />
                        <span className="absolute top-2 left-2 grid h-7 min-w-7 place-items-center rounded-full bg-ink px-2 text-[12px] font-bold text-on-ink tabular-nums">{i + 1}</span>
                      </div>
                      {puedeEditar && (
                        <div className="flex items-center justify-between px-1">
                          <span className="flex">
                            <BotonPagina etiqueta={`Mover la página ${i + 1} antes`} disabled={i === 0 || ocupado} onClick={() => mover(i, -1)}><ArrowLeft className="size-4" /></BotonPagina>
                            <BotonPagina etiqueta={`Mover la página ${i + 1} después`} disabled={i === g.paginas.length - 1 || ocupado} onClick={() => mover(i, 1)}><ArrowRight className="size-4" /></BotonPagina>
                          </span>
                          <BotonPagina etiqueta={`Quitar la página ${i + 1}`} disabled={ocupado} peligro
                            onClick={() => { if (confirm(`¿Quitar la página ${i + 1} de la carta?`)) cambiar('DELETE', `carta/paginas/${p.id}`, undefined, 'Página quitada'); }}>
                            <Trash2 className="size-4" />
                          </BotonPagina>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </Tarjeta>
          )}

          {g && (
            <Tarjeta titulo="Códigos QR" subtitulo="Uno por cada lugar donde lo pongas: así sabes cuál se escanea más"
              accion={puedeEditar && nuevoQr === null ? <PastillaSuave icono={QrCode} onClick={() => setNuevoQr('')}>Nuevo QR</PastillaSuave> : undefined}>
              {dir && !dir.fija && (
                <p className={cx('mb-4 flex items-start gap-2 rounded-2xl p-3 text-[12px]', dir.temporal ? 'bg-warn-soft text-ink-2' : 'bg-surface-2 text-muted')}>
                  <CircleAlert className={cx('mt-px size-4 shrink-0', dir.temporal && 'text-warn-text')} />
                  <span>
                    {dir.temporal
                      ? <><b className="font-semibold text-warn-text">No imprimas estos QR todavía.</b> Llevan la dirección <b className="font-semibold">{dir.base.replace(/^https?:\/\//, '')}</b>, que no es la definitiva de la app: un QR impreso con ella dejaría de servir. Entra desde la dirección definitiva para generarlos.</>
                      : <>Los QR llevan la dirección <b className="font-semibold text-ink-2">{dir.base.replace(/^https?:\/\//, '')}</b>. Un QR impreso es permanente: si la app cambia de dirección, habría que imprimirlos de nuevo.</>}
                  </span>
                </p>
              )}

              {nuevoQr !== null && (
                <form className="mb-4 rounded-2xl bg-surface-2 p-4"
                  onSubmit={async e => { e.preventDefault(); if (await cambiar('POST', 'carta/qrs', { nombre: nuevoQr.trim() || 'Carta' }, 'Código QR creado')) setNuevoQr(null); }}>
                  <Campo etiqueta="Dónde lo vas a poner" htmlFor="qr-nombre">
                    <Entrada id="qr-nombre" value={nuevoQr} onChange={e => setNuevoQr(e.target.value)} maxLength={40} autoFocus placeholder="Ej: Mesas" className="bg-surface!" />
                  </Campo>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {NOMBRES_QR.map(n => (
                      <button key={n} type="button" aria-pressed={nuevoQr === n} onClick={() => setNuevoQr(n)}
                        className={cx('foco h-10 rounded-full px-3.5 text-[13px] font-semibold transition active:scale-[0.97]',
                          nuevoQr === n ? 'bg-accent-soft text-accent-strong ring-2 ring-accent' : 'bg-surface text-ink-2 hover:text-ink')}>{n}</button>
                    ))}
                  </div>
                  <div className="mt-3 flex justify-end gap-2">
                    <button type="button" onClick={() => setNuevoQr(null)} className="foco h-11 rounded-full px-4 text-[14px] font-semibold text-muted transition hover:text-ink">Cancelar</button>
                    <button type="submit" disabled={ocupado} className="foco h-11 rounded-full bg-ink px-5 text-[14px] font-semibold text-on-ink transition hover:opacity-90 disabled:opacity-40">Crear QR</button>
                  </div>
                </form>
              )}

              {g.qrs.length === 0 && nuevoQr === null ? (
                <Vacio icono={QrCode} titulo="Aún no hay códigos QR"
                  texto={hayCarta ? 'Crea uno, imprímelo y ponlo en las mesas o en el mostrador.' : 'Puedes crearlos ya; abrirán la carta en cuanto la subas.'}
                  accion={puedeEditar ? <BotonPrimario onClick={() => setNuevoQr('Mesas')}><QrCode /> Crear el primero</BotonPrimario> : undefined} />
              ) : (
                <ul className="flex flex-col divide-y divide-line">
                  {g.qrs.map(q => dir && (
                    <FilaQr key={q.id} q={q} url={`${dir.base}/q/${q.codigo}`} local={g.carta?.titulo || nombre} puedeEditar={puedeEditar} ocupado={ocupado}
                      onBorrar={() => { if (confirm(`¿Borrar el QR «${q.nombre}»? Los que ya estén impresos con ese código dejarán de abrir la carta.`)) cambiar('DELETE', `carta/qrs/${q.id}`, undefined, 'Código QR borrado'); }} />
                  ))}
                </ul>
              )}
            </Tarjeta>
          )}
        </div>
      </div>
    </>
  );
}

function BotonPagina({ etiqueta, onClick, disabled, peligro, children }: { etiqueta: string; onClick: () => void; disabled?: boolean; peligro?: boolean; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={etiqueta} title={etiqueta} onClick={onClick} disabled={disabled}
      className={cx('foco grid size-11 place-items-center rounded-full transition hover:bg-surface-3 disabled:pointer-events-none disabled:opacity-30', peligro ? 'text-neg-text' : 'text-ink-2')}>
      {children}
    </button>
  );
}

/** Un QR: su imagen (generada aquí mismo), cuánto se ha escaneado y los botones para descargarlo o imprimirlo. */
function FilaQr({ q, url, local, puedeEditar, ocupado, onBorrar }: { q: QrCarta; url: string; local: string; puedeEditar: boolean; ocupado: boolean; onBorrar: () => void }) {
  const { avisar } = useDatos();
  const [imagen, setImagen] = useState('');

  useEffect(() => {
    let vigente = true;
    // Siempre negro sobre blanco (también en modo oscuro): es lo que mejor leen las cámaras
    QRCode.toDataURL(url, { width: 1024, margin: 2, errorCorrectionLevel: 'M', color: { dark: '#000000', light: '#ffffff' } })
      .then(d => { if (vigente) setImagen(d); }).catch(() => {});
    return () => { vigente = false; };
  }, [url]);

  const archivo = `qr-${q.nombre.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'carta'}.png`;

  const imprimir = () => {
    const v = window.open('', '_blank', 'width=720,height=900');
    if (!v) return avisar('El navegador bloqueó la ventana para imprimir: permite las ventanas emergentes');
    v.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>QR · ${escapar(local)}</title><style>
      @page { margin: 14mm; }
      * { box-sizing: border-box; }
      body { margin: 0; font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; color: #111; background: #fff; }
      main { min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 18px; text-align: center; padding: 24px; }
      h1 { margin: 0; font-size: 34px; font-weight: 800; letter-spacing: -0.02em; }
      img { width: min(78vw, 110mm); height: auto; }
      .g { margin: 0; font-size: 24px; font-weight: 700; }
      .n { margin: 0; font-size: 13px; color: #666; }
    </style></head><body><main><h1>${escapar(local)}</h1><img src="${imagen}" alt=""><p class="g">Escanea para ver la carta</p><p class="n">${escapar(q.nombre)}</p></main>
    <script>window.onload = function () { setTimeout(function () { window.print(); }, 200); };<\/script></body></html>`);
    v.document.close();
  };

  return (
    <li className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <span className="grid size-[76px] shrink-0 place-items-center overflow-hidden rounded-2xl bg-white p-1 ring-1 ring-line">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {imagen ? <img src={imagen} alt={`Código QR ${q.nombre}`} className="size-full" /> : <QrCode className="size-7 text-[#9b9aa1]" />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-semibold">{q.nombre}</p>
          <p className="text-[12px] text-muted"><b className="font-semibold text-ink-2 tabular-nums">{q.hoy}</b> hoy · <b className="font-semibold text-ink-2 tabular-nums">{q.total}</b> en total</p>
          <p className="truncate font-mono text-[11px] text-muted" title={url}>{url.replace(/^https?:\/\//, '')}</p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {imagen
          ? <a href={imagen} download={archivo} className="foco inline-flex h-11 items-center gap-1.5 rounded-full bg-accent-soft px-4 text-[13px] font-semibold text-accent-strong transition hover:brightness-95 active:scale-[0.97]"><Download className="size-4" /> PNG</a>
          : <span className="inline-flex h-11 items-center gap-1.5 rounded-full bg-surface-2 px-4 text-[13px] font-semibold text-muted"><Check className="size-4" /> …</span>}
        <button type="button" onClick={imprimir} disabled={!imagen}
          className="foco inline-flex h-11 items-center gap-1.5 rounded-full bg-surface-2 px-4 text-[13px] font-semibold text-ink transition hover:bg-surface-3 active:scale-[0.97] disabled:opacity-40">
          <Printer className="size-4" /> Imprimir
        </button>
        {puedeEditar && (
          <button type="button" onClick={onBorrar} disabled={ocupado} aria-label={`Borrar el QR ${q.nombre}`} title="Borrar"
            className="foco grid size-11 place-items-center rounded-full text-neg-text transition hover:bg-neg-soft disabled:opacity-40">
            <Trash2 className="size-4" />
          </button>
        )}
      </div>
    </li>
  );
}
