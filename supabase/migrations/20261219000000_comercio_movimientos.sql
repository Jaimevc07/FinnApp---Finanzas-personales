-- Comercio de un movimiento (clave del catálogo de lib/comercios.ts: "ara", "spotify", "terpel"…).
-- Lo llena el registro en lenguaje natural para mostrar el logo y recordar la categoría de la última vez.
-- Opcional: los movimientos viejos lo reconocen por su descripción.
alter table movimientos add column if not exists comercio text;
alter table movimientos drop constraint if exists movimientos_comercio_formato;
alter table movimientos add constraint movimientos_comercio_formato check (comercio is null or comercio ~ '^[a-z0-9-]{1,40}$');
