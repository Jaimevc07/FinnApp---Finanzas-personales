// Service worker de Finanzas Hogar.
// - Páginas: red primero; sin conexión, la última versión guardada.
// - Archivos estáticos de Next (_next/static) e íconos: caché primero (llevan hash).
// - API: siempre red. La app guarda su propia copia de los datos para mostrarlos sin conexión.
// - Notificaciones (Web Push): muestra el aviso, responde a sus botones y abre la app donde toca.
// - En localhost no se cachea nada (en desarrollo serviría código viejo).
const VERSION = 'fh-v2';
const PAGINAS = `${VERSION}-paginas`;
const ESTATICOS = `${VERSION}-estaticos`;

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => !k.startsWith(VERSION)).map(k => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;
  if (self.location.hostname === 'localhost' || self.location.hostname === '127.0.0.1') return;

  if (url.pathname.startsWith('/_next/static/') || url.pathname.startsWith('/pwa/') || /\.(png|svg|ico|woff2?)$/.test(url.pathname)) {
    event.respondWith(
      caches.open(ESTATICOS).then(async cache => {
        const guardada = await cache.match(req);
        if (guardada) return guardada;
        const resp = await fetch(req);
        if (resp.ok) cache.put(req, resp.clone());
        return resp;
      }),
    );
    return;
  }

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then(resp => {
          if (resp.ok && !resp.redirected) {
            const copia = resp.clone();
            caches.open(PAGINAS).then(c => c.put(url.pathname, copia));
          }
          return resp;
        })
        .catch(async () => {
          const cache = await caches.open(PAGINAS);
          return (await cache.match(url.pathname)) || (await cache.match('/')) || Response.error();
        }),
    );
  }
});

/* ---------- Notificaciones ---------- */
self.addEventListener('push', event => {
  let a = {};
  try { a = event.data ? event.data.json() : {}; } catch { a = { titulo: 'Finanzas Hogar', cuerpo: event.data ? event.data.text() : '' }; }
  event.waitUntil(self.registration.showNotification(a.titulo || 'Finanzas Hogar', {
    body: a.cuerpo || '',
    icon: '/pwa/192',
    badge: '/pwa/192',
    tag: a.tag,
    renotify: false,
    data: { url: a.url || '/', ...(a.datos || {}) },
    // Android muestra los botones; iPhone los ignora (ahí se abre la app con todo lleno)
    actions: (a.acciones || []).slice(0, 2).map(x => ({ action: x.accion, title: x.titulo })),
  }));
});

/** Abre la app en la dirección del aviso: si ya hay una ventana, la usa. */
async function abrir(url) {
  const destino = new URL(url || '/', self.location.origin).href;
  const ventanas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  for (const v of ventanas) {
    if ('focus' in v) {
      await v.focus();
      if ('navigate' in v) return v.navigate(destino);
      return;
    }
  }
  return self.clients.openWindow(destino);
}

self.addEventListener('notificationclick', event => {
  const n = event.notification;
  const d = n.data || {};
  n.close();
  if (event.action === 'cerrar') return;
  if (['pagado', 'recibido', 'aportar'].includes(event.action) && d.registro) {
    // Registra sin abrir la app; si no se puede (sin sesión, sin conexión), abre la app con todo lleno
    event.waitUntil(
      fetch('/api/push/accion', {
        method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cuaderno: d.cuaderno, registro: d.registro }),
      })
        .then(async r => {
          if (!r.ok) throw new Error(String(r.status));
          const { registrado } = await r.json();
          const nombre = d.registro.descripcion || 'Movimiento';
          return self.registration.showNotification(registrado ? `${nombre} registrado ✓` : `${nombre} ya estaba registrado`, {
            body: registrado ? 'Quedó en Movimientos con el valor del presupuesto. Toca para revisarlo.' : 'No se registró otra vez.',
            icon: '/pwa/192', badge: '/pwa/192', tag: `${d.clave || 'accion'}:ok`, data: { url: '/movimientos' },
          });
        })
        .catch(() => abrir(d.url)),
    );
    return;
  }
  event.waitUntil(abrir(d.url));
});
