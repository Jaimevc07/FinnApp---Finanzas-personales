// Cada pestaña tiene su color de acción y selección (los valores viven en app/globals.css, data-tono en <html>).
export type Tono = 'violeta' | 'azul' | 'turquesa' | 'fucsia' | 'rosa';

/** Prefijo de ruta → tono. El primero que coincida gana; Inicio y lo demás quedan en violeta. */
export const TONOS_RUTA: [string, Tono][] = [
  ['/movimientos', 'azul'],
  ['/presupuesto', 'turquesa'],
  ['/plan', 'fucsia'],
  ['/listas', 'rosa'],
  // Cuaderno de negocio: Pedidos (inicio) violeta, Productos turquesa, Movimientos azul, Carta rosa
  ['/productos', 'turquesa'],
  ['/carta', 'rosa'],
];

export const tonoDeRuta = (path: string): Tono => TONOS_RUTA.find(([p]) => path.startsWith(p))?.[1] ?? 'violeta';

/** Versión en una línea para el script que corre antes de pintar (evita el destello del tono por defecto). */
export const scriptTono = `try{var p=location.pathname,m=${JSON.stringify(TONOS_RUTA)},t='violeta';for(var i=0;i<m.length;i++)if(p.indexOf(m[i][0])===0){t=m[i][1];break}document.documentElement.dataset.tono=t}catch(e){}`;
