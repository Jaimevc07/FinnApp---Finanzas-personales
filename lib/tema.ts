// Tema claro / oscuro / del sistema: se guarda en localStorage ('fh-tema') y se aplica con data-theme en <html>.
export type Tema = 'sistema' | 'claro' | 'oscuro';

export const COLOR_BARRA = { claro: '#ffffff', oscuro: '#000000' } as const;

const pintarBarra = (c: string) => document.querySelectorAll('meta[name="theme-color"]').forEach(m => m.setAttribute('content', c));

export function temaGuardado(): Tema {
  try {
    const t = localStorage.getItem('fh-tema');
    if (t === 'claro' || t === 'oscuro') return t;
  } catch { /* sin almacenamiento */ }
  return 'sistema';
}

export const esOscuro = (t: Tema) => t === 'oscuro' || (t === 'sistema' && matchMedia('(prefers-color-scheme: dark)').matches);

export function aplicarTema(t: Tema) {
  const r = document.documentElement;
  // Mientras cambia, los colores pasan suave (la clase se quita sola para no animar todo el tiempo)
  r.classList.add('cambiando-tema');
  window.setTimeout(() => r.classList.remove('cambiando-tema'), 320);
  if (t === 'sistema') delete r.dataset.theme;
  else r.dataset.theme = t === 'oscuro' ? 'dark' : 'light';
  // La barra de estado del celular se funde con el fondo
  pintarBarra(esOscuro(t) ? COLOR_BARRA.oscuro : COLOR_BARRA.claro);
  try { if (t === 'sistema') localStorage.removeItem('fh-tema'); else localStorage.setItem('fh-tema', t); } catch { /* */ }
}
