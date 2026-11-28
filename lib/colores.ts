// Cada categoría tiene su tono (para el tile de su ícono): se usa con data-cat={colorCategoria(...)}.
// Los colores (fondo suave + ícono) viven en app/globals.css (--cat-*) y cambian solos con el tema.
// El verde y el rojo no están en la paleta: siguen reservados para lo que entra y lo que sale.
export const PALETA = ['violeta', 'azul', 'turquesa', 'fucsia', 'ambar', 'indigo', 'rosa', 'cielo'] as const;
export type ColorCategoria = (typeof PALETA)[number];

type ConNombre = { nombre: string };

function hash(texto: string) {
  let h = 0;
  for (const ch of texto.toLowerCase()) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h;
}

/** Por la posición de la categoría en el cuaderno (vecinas con tonos distintos); si no está, por su nombre. */
export function colorCategoria(nombre: string, categorias: ConNombre[] = []): ColorCategoria {
  const i = categorias.findIndex(c => c.nombre === nombre);
  return PALETA[(i >= 0 ? i : hash(nombre)) % PALETA.length];
}
