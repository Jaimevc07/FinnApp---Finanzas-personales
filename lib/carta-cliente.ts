'use client';
// Preparar y subir la carta desde el navegador. La carta siempre se guarda como imágenes JPG (una por página):
// una foto se reduce a 1600 px de ancho y un PDF se convierte página por página (con pdf.js, que se carga
// solo aquí). Las imágenes van directo al almacenamiento con una dirección firmada que entrega la app.
import { supabaseNavegador } from './supabase/cliente';
import type { GestionCarta } from './tipos';

export const MAX_PAGINAS_CARTA = 20;
const ANCHO_MAX = 1600;
const BUCKET = 'cartas';

type PaginaLista = { blob: Blob; ancho: number; alto: number };
type Pedir = <T>(metodo: string, url: string, body?: unknown, silencioso?: boolean) => Promise<T>;

const esPdf = (f: File) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name);
const esImagen = (f: File) => /^image\/(jpeg|png|webp)$/.test(f.type) || /\.(jpe?g|png|webp)$/i.test(f.name);

function lienzo(ancho: number, alto: number) {
  const c = document.createElement('canvas');
  c.width = ancho;
  c.height = alto;
  return c;
}

const aJpg = (c: HTMLCanvasElement) => new Promise<Blob>((ok, mal) =>
  c.toBlob(b => (b ? ok(b) : mal(new Error('No se pudo preparar la imagen'))), 'image/jpeg', 0.85));

async function deImagen(f: File): Promise<PaginaLista> {
  const img = await createImageBitmap(f).catch(() => null);
  if (!img) throw new Error(`No se pudo leer «${f.name}». Prueba con una imagen JPG o PNG.`);
  try {
    const escala = Math.min(1, ANCHO_MAX / img.width);
    const c = lienzo(Math.max(1, Math.round(img.width * escala)), Math.max(1, Math.round(img.height * escala)));
    const ctx = c.getContext('2d')!;
    // Fondo blanco: un PNG con transparencia no debe quedar negro al pasar a JPG
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0, c.width, c.height);
    return { blob: await aJpg(c), ancho: c.width, alto: c.height };
  } finally {
    img.close();
  }
}

async function dePdf(f: File, cupo: number): Promise<PaginaLista[]> {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/legacy/build/pdf.worker.min.mjs', import.meta.url).toString();
  const tarea = pdfjs.getDocument({ data: new Uint8Array(await f.arrayBuffer()) });
  const doc = await tarea.promise.catch(() => { throw new Error(`No se pudo abrir «${f.name}». Revisa que el PDF no esté dañado ni tenga contraseña.`); });
  try {
    if (doc.numPages > cupo) throw new Error(`«${f.name}» tiene ${doc.numPages} páginas y solo caben ${cupo} más (la carta admite hasta ${MAX_PAGINAS_CARTA}).`);
    const paginas: PaginaLista[] = [];
    for (let n = 1; n <= doc.numPages; n++) {
      const pagina = await doc.getPage(n);
      const base = pagina.getViewport({ scale: 1 });
      const viewport = pagina.getViewport({ scale: Math.min(4, ANCHO_MAX / base.width) });
      const c = lienzo(Math.max(1, Math.round(viewport.width)), Math.max(1, Math.round(viewport.height)));
      await pagina.render({ canvas: c, viewport, background: '#ffffff' }).promise;
      paginas.push({ blob: await aJpg(c), ancho: c.width, alto: c.height });
      pagina.cleanup();
    }
    return paginas;
  } finally {
    await tarea.destroy().catch(() => {});
  }
}

/**
 * Convierte los archivos elegidos en páginas JPG, las sube y las registra en la carta.
 * `cupo`: cuántas páginas más caben. `avance` recibe textos cortos para mostrar el progreso.
 */
export async function subirCarta(archivos: File[], pedir: Pedir, o: { reemplazar: boolean; cupo: number; avance: (texto: string) => void }): Promise<GestionCarta> {
  const validos = archivos.filter(f => esPdf(f) || esImagen(f));
  if (!validos.length) throw new Error('Elige imágenes (JPG, PNG o WebP) o un PDF.');
  if (validos.length < archivos.length) o.avance('Algunos archivos no son imágenes ni PDF y se omiten');

  const paginas: PaginaLista[] = [];
  for (const [i, f] of validos.entries()) {
    o.avance(`Preparando ${i + 1} de ${validos.length}…`);
    const nuevas = esPdf(f) ? await dePdf(f, o.cupo - paginas.length) : [await deImagen(f)];
    paginas.push(...nuevas);
    if (paginas.length > o.cupo) throw new Error(`Solo caben ${o.cupo} páginas más (la carta admite hasta ${MAX_PAGINAS_CARTA}).`);
  }

  o.avance('Pidiendo permiso para subir…');
  const { subidas } = await pedir<{ subidas: { ruta: string; token: string }[] }>('POST', 'carta/subidas', { cantidad: paginas.length }, true);
  const almacen = supabaseNavegador().storage.from(BUCKET);
  for (const [i, p] of paginas.entries()) {
    o.avance(`Subiendo página ${i + 1} de ${paginas.length}…`);
    const { error } = await almacen.uploadToSignedUrl(subidas[i].ruta, subidas[i].token, p.blob, { contentType: 'image/jpeg' });
    if (error) throw new Error(`No se pudo subir la página ${i + 1}. Revisa la conexión e inténtalo de nuevo.`);
  }

  o.avance('Guardando la carta…');
  return pedir<GestionCarta>('POST', 'carta/paginas', {
    reemplazar: o.reemplazar,
    paginas: paginas.map((p, i) => ({ ruta: subidas[i].ruta, ancho: p.ancho, alto: p.alto })),
  }, true);
}
