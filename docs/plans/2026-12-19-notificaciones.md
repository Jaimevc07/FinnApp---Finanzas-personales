# Plan · Notificaciones al celular (Web Push)

**Objetivo:** avisos en el celular aunque la app esté cerrada, con botones para registrar sin abrirla
(Android) y, al tocarlos, la app abierta en la pantalla correcta (todos).

## Piezas
| Pieza | Archivo |
|---|---|
| Tablas `push_suscripciones` (un celular en un cuaderno, con los tipos de aviso que quiere) y `push_enviados` (para no repetir un aviso) | `supabase/migrations/20261219010000_notificaciones.sql` |
| Qué avisar (los 9 tipos), envío con VAPID y limpieza de suscripciones vencidas | `lib/avisos.ts` (cálculo) · `lib/servidor/avisos.ts` (envío) |
| Activar, desactivar, elegir tipos y probar | `app/api/push/suscripcion`, `app/api/push/probar` |
| Botones de la notificación ("Ya lo pagué", "Ya llegó", "Aportar") | `app/api/push/accion` |
| Envío programado 7:00 a. m. y 8:00 p. m. (hora Colombia) | `app/api/push/programado` + `vercel.json` `schedules` (ruta protegida con `CRON_SECRET`) |
| Aviso inmediato cuando otra persona registra un movimiento | `app/api/movimientos` (con `after()`, sin demorar la respuesta) |
| Mostrar el aviso y responder a sus botones | `public/sw.js` |
| Activar y elegir avisos | `components/notificaciones.tsx` en Ajustes · `lib/push-cliente.ts` |
| Abrir la app en la pantalla del aviso | `components/shell.tsx` (`?nuevo=1&rubro=…`, `?recibo=…`, `?pagos=1`) |

## Los 9 avisos
| Tipo | Cuándo | Botones (Android) | Al tocar |
|---|---|---|---|
| pagos | 3 días antes, el día antes, el día, y 1 y 3 días después si no se registró | Ya lo pagué · Recordar mañana | Registro lleno |
| ingresos | El día en que debe llegar | Ya llegó | Registro lleno |
| presupuesto | Al llegar al 90 % y al pasarse (una vez por mes y categoría) | — | Presupuesto |
| movimientos | Al instante, cuando otra persona del cuaderno registra algo | — | Su recibo |
| resumen | Lunes (la semana) y día 1 (cierre del mes) | — | Inicio |
| metas | Al llegar al 50 % y al 100 %; el 25 si falta el aporte del mes | Aportar | Plan |
| tarjetas | Día de corte; cupo por debajo del 10 % | — | Plan |
| registrar | 8:00 p. m. si en el día no se registró nada | Registrar gasto | "¿Qué pasó?" |
| pedidos | 7:00 a. m., pedidos por cobrar de días anteriores (negocio) | — | Pedidos |

## Configuración
- `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` (ya en `.env.local`), `VAPID_SUBJECT` (opcional) y `CRON_SECRET` en Vercel.
- iPhone: solo con la app instalada en la pantalla de inicio (iOS 16.4+), sin botones en la notificación.
