// Carta por QR: imágenes que sube el dueño, una dirección pública y códigos QR que cuentan sus escaneos.
// La gestión corre dentro de enCuaderno() (RLS). El lado público (sin sesión) lee con el usuario del
// servidor y solo toca cartas, carta_paginas, carta_qrs y carta_escaneos.
import { randomBytes, randomUUID } from 'node:crypto';
import { hoyNegocio } from '../pedidos';
import { configSupabase } from '../supabase/config';
import { supabaseAdmin } from '../supabase/servidor';
import type { GestionCarta, PaginaCarta } from '../tipos';
import { ejecutar, insertar, todas, una } from './db';
import type { CuadernoActual } from './sesion';

type Fila = Record<string, unknown>;
export const BUCKET_CARTAS = 'cartas';
export const MAX_PAGINAS = 20;
const texto = (v: unknown, max = 160) => String(v ?? '').trim().slice(0, max);
const urlPublica = (ruta: string) => `${configSupabase().url}/storage/v1/object/public/${BUCKET_CARTAS}/${ruta}`;
/** Direcciones que ya usa la app debajo de /carta/ o que confundirían */
const SLUGS_RESERVADOS = new Set(['no-disponible', 'nueva', 'api', 'carta']);

/** "Perros El Paisa #2" → "perros-el-paisa-2" */
export function aSlug(v: unknown): string {
  return String(v ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, '');
}

/* ---------- Gestión (con sesión, dentro del cuaderno) ---------- */
export async function leerGestion(): Promise<GestionCarta> {
  const hoy = hoyNegocio();
  const [carta, paginas, qrs] = [
    await una<NonNullable<GestionCarta['carta']>>('SELECT slug, titulo, publicada, actualizado FROM cartas'),
    await todas<{ id: number; ruta: string; ancho: number; alto: number; orden: number }>('SELECT id, ruta, ancho, alto, orden FROM carta_paginas ORDER BY orden, id'),
    await todas<GestionCarta['qrs'][number]>(`SELECT q.id, q.nombre, q.codigo, q.creado,
        COALESCE((SELECT e.cantidad FROM carta_escaneos e WHERE e.qr_id = q.id AND e.dia = ?), 0)::int AS hoy,
        COALESCE((SELECT SUM(e.cantidad) FROM carta_escaneos e WHERE e.qr_id = q.id), 0)::int AS total
      FROM carta_qrs q ORDER BY q.id`, hoy),
  ];
  return { carta: carta ?? null, paginas: paginas.map(p => ({ id: p.id, url: urlPublica(p.ruta), ancho: p.ancho, alto: p.alto, orden: p.orden })), qrs };
}

/**
 * Crea la carta del cuaderno si aún no existe, con una dirección propuesta desde el nombre del local.
 * Las direcciones son únicas entre todos los cuadernos y desde aquí solo se ve el propio (RLS): se intenta
 * insertar y, si la dirección ya es de otro local, la base no inserta y se prueba con la siguiente (-2, -3…).
 */
async function asegurarCarta(c: CuadernoActual) {
  if (await una('SELECT 1 FROM cartas')) return;
  const base = aSlug(c.nombre).length >= 3 ? aSlug(c.nombre) : 'carta';
  for (let i = 1; i <= 12; i++) {
    const slug = i === 1 ? base : i <= 8 ? `${base.slice(0, 36)}-${i}` : `${base.slice(0, 30)}-${randomBytes(3).toString('hex')}`;
    if (SLUGS_RESERVADOS.has(slug)) continue;
    if (await ejecutar('INSERT INTO cartas (slug, titulo) VALUES (?, ?) ON CONFLICT DO NOTHING', slug, c.nombre.slice(0, 80))) return;
  }
  throw new Error('No se pudo crear la dirección de la carta. Inténtalo de nuevo.');
}

/** Cambia la dirección (slug), el título o si está publicada. */
export async function editarCarta(c: CuadernoActual, b: Fila) {
  await asegurarCarta(c);
  if (b.slug !== undefined) {
    const slug = aSlug(b.slug);
    if (slug.length < 3) throw new Error('La dirección debe tener al menos 3 letras o números');
    if (SLUGS_RESERVADOS.has(slug)) throw new Error('Esa dirección no se puede usar: elige otra');
    try {
      await ejecutar('UPDATE cartas SET slug = ?, actualizado = now() WHERE slug <> ?', slug, slug);
    } catch (e) {
      if (/unique|duplicate|cartas_slug/i.test(e instanceof Error ? e.message : '')) throw new Error('Esa dirección ya está ocupada por otro local: prueba con otra');
      throw e;
    }
  }
  if (b.titulo !== undefined) await ejecutar('UPDATE cartas SET titulo = ?, actualizado = now()', texto(b.titulo, 80));
  if (b.publicada !== undefined) await ejecutar('UPDATE cartas SET publicada = ?, actualizado = now()', !!b.publicada);
}

/** Rutas dentro del bucket y sus direcciones firmadas para subir desde el navegador (una imagen JPG por página). */
export async function prepararSubidas(c: CuadernoActual, cantidad: unknown): Promise<{ subidas: { ruta: string; token: string }[] }> {
  const n = Math.round(Number(cantidad) || 0);
  if (n < 1 || n > MAX_PAGINAS) throw new Error(`Se pueden subir entre 1 y ${MAX_PAGINAS} páginas a la vez`);
  const almacen = supabaseAdmin().storage.from(BUCKET_CARTAS);
  const subidas: { ruta: string; token: string }[] = [];
  for (let i = 0; i < n; i++) {
    const ruta = `${c.id}/${randomUUID()}.jpg`;
    const { data, error } = await almacen.createSignedUploadUrl(ruta);
    if (error || !data) throw new Error('No se pudo preparar la subida. Revisa que exista el almacenamiento «cartas» en Supabase.');
    subidas.push({ ruta, token: data.token });
  }
  return { subidas };
}

const rutaValida = (c: CuadernoActual, ruta: unknown): ruta is string =>
  typeof ruta === 'string' && new RegExp(`^${c.id}/[0-9a-f-]{36}\\.jpg$`).test(ruta);

/**
 * Registra las páginas ya subidas. Con `reemplazar`, quita las anteriores. Devuelve las rutas de los
 * archivos que sobran, para borrarlos del almacenamiento cuando la transacción termine.
 */
export async function registrarPaginas(c: CuadernoActual, b: Fila): Promise<{ gestion: GestionCarta; sobran: string[] }> {
  const nuevas = Array.isArray(b.paginas) ? (b.paginas as Fila[]) : [];
  if (!nuevas.length) throw new Error('No llegó ninguna página');
  for (const p of nuevas) if (!rutaValida(c, p.ruta)) throw new Error('Página no válida');
  await asegurarCarta(c);
  let sobran: string[] = [];
  if (b.reemplazar) {
    sobran = (await todas<{ ruta: string }>('DELETE FROM carta_paginas RETURNING ruta')).map(x => x.ruta);
  }
  const { n, m } = (await una<{ n: number; m: number }>('SELECT COUNT(*)::int AS n, COALESCE(MAX(orden), -1)::int AS m FROM carta_paginas'))!;
  if (n + nuevas.length > MAX_PAGINAS) throw new Error(`La carta puede tener hasta ${MAX_PAGINAS} páginas`);
  for (const [i, p] of nuevas.entries()) {
    await insertar('INSERT INTO carta_paginas (ruta, ancho, alto, orden) VALUES (?, ?, ?, ?)',
      p.ruta as string, Math.max(0, Math.round(Number(p.ancho) || 0)), Math.max(0, Math.round(Number(p.alto) || 0)), m + 1 + i);
  }
  await ejecutar('UPDATE cartas SET actualizado = now()');
  return { gestion: await leerGestion(), sobran };
}

export async function quitarPagina(id: number): Promise<{ gestion: GestionCarta; sobran: string[] }> {
  const p = await una<{ ruta: string }>('DELETE FROM carta_paginas WHERE id = ? RETURNING ruta', id);
  await ejecutar('UPDATE cartas SET actualizado = now()');
  return { gestion: await leerGestion(), sobran: p ? [p.ruta] : [] };
}

/** Nuevo orden de las páginas: la lista de ids, de la primera a la última. */
export async function ordenarPaginas(b: Fila) {
  const ids = Array.isArray(b.orden) ? b.orden.map(Number).filter(Number.isInteger) : [];
  for (const [i, id] of ids.entries()) await ejecutar('UPDATE carta_paginas SET orden = ? WHERE id = ?', i, id);
  await ejecutar('UPDATE cartas SET actualizado = now()');
}

/** Borra archivos del almacenamiento (después de confirmar la base). Si falla, quedan huérfanos pero no rompe nada. */
export async function borrarArchivos(rutas: string[]) {
  if (rutas.length) await supabaseAdmin().storage.from(BUCKET_CARTAS).remove(rutas);
}

/* ---------- Códigos QR ---------- */
const ALFABETO = 'abcdefghjkmnpqrstuvwxyz23456789'; // sin letras que se confunden (i, l, o, 0, 1)
const codigoNuevo = () => Array.from(randomBytes(7), b => ALFABETO[b % ALFABETO.length]).join('');

export async function crearQr(c: CuadernoActual, b: Fila) {
  await asegurarCarta(c);
  const nombre = texto(b.nombre, 40) || 'Carta';
  const { n } = (await una<{ n: number }>('SELECT COUNT(*)::int AS n FROM carta_qrs'))!;
  if (n >= 30) throw new Error('Ya hay muchos códigos QR: borra alguno que no uses');
  for (let intento = 0; intento < 5; intento++) {
    // El código es único en toda la app: si choca con el de otro local, se genera otro
    if (await ejecutar('INSERT INTO carta_qrs (nombre, codigo) VALUES (?, ?) ON CONFLICT DO NOTHING', nombre, codigoNuevo())) return;
  }
  throw new Error('No se pudo crear el código. Inténtalo de nuevo.');
}

export async function renombrarQr(id: number, b: Fila) {
  await ejecutar('UPDATE carta_qrs SET nombre = ? WHERE id = ?', texto(b.nombre, 40) || 'Carta', id);
}

export async function borrarQr(id: number) {
  await ejecutar('DELETE FROM carta_qrs WHERE id = ?', id);
}

/* ---------- Lado público (sin sesión, sin cuaderno) ---------- */
/** La carta publicada de un slug, con sus páginas; null si no existe o no está publicada. */
export async function cartaPublica(slug: string): Promise<{ titulo: string; paginas: PaginaCarta[] } | null> {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length > 40) return null;
  const c = await una<{ cuaderno_id: number; titulo: string }>('SELECT cuaderno_id, titulo FROM cartas WHERE slug = ? AND publicada', slug);
  if (!c) return null;
  const paginas = await todas<{ id: number; ruta: string; ancho: number; alto: number; orden: number }>(
    'SELECT id, ruta, ancho, alto, orden FROM carta_paginas WHERE cuaderno_id = ? ORDER BY orden, id', c.cuaderno_id);
  return { titulo: c.titulo, paginas: paginas.map(p => ({ id: p.id, url: urlPublica(p.ruta), ancho: p.ancho, alto: p.alto, orden: p.orden })) };
}

/** Un escaneo de un QR: suma uno al día de hoy y devuelve el slug de la carta a la que lleva (o null). */
export async function contarEscaneo(codigo: string): Promise<string | null> {
  if (!/^[a-z0-9]{4,16}$/.test(codigo)) return null;
  const q = await una<{ id: number; cuaderno_id: number; slug: string }>(
    'SELECT q.id, q.cuaderno_id, c.slug FROM carta_qrs q JOIN cartas c ON c.cuaderno_id = q.cuaderno_id WHERE q.codigo = ?', codigo);
  if (!q) return null;
  await ejecutar(`INSERT INTO carta_escaneos (qr_id, cuaderno_id, dia, cantidad) VALUES (?, ?, ?, 1)
    ON CONFLICT (qr_id, dia) DO UPDATE SET cantidad = carta_escaneos.cantidad + 1`, q.id, q.cuaderno_id, hoyNegocio());
  return q.slug;
}
