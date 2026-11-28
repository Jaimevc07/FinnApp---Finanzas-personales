-- Datos de ejemplo para un cuaderno de negocio vacío (una heladería): productos, pedidos del 1 al 27 de
-- noviembre con sus pagos, tres pedidos de hoy, ventas del día en Movimientos, gastos del mes y la carta
-- con dos QR y sus escaneos. Las páginas de la carta se suben desde la app.
-- Solo inserta: no borra ni cambia nada de lo que ya existe.
--
-- Uso: cambia el nombre del cuaderno en la línea marcada y pégalo en el SQL Editor de Supabase.
-- Si el cuaderno ya tiene productos, pedidos o movimientos, no hace nada (falla con un aviso).
do $$
declare
  c int := (select id from cuadernos where lower(nombre) = lower('FROZZE') and tipo = 'negocio' order by id limit 1); -- ← nombre del cuaderno
  yo uuid; minombre text; hoy text;
  d date; n int; i int; j int; k int; t timestamptz; tiempos timestamptz[];
  ped int; num int := 0; idx int; cant int; usados int[]; tries int;
  ids int[]; precios int[]; nombres text[]; m int;
  top_id int; top_precio int;
  subtotal int; dscto int; total int; r float8; v_medio text; etiq text; nota text; motivo text;
  etiquetas text[] := array['Mesa 1','Mesa 2','Mesa 3','Mesa 4','Mesa 5','Mesa 6','Para llevar','Para llevar','Domicilio','Laura','Camilo','Sofía','','','',''];
  notas text[] := array['sin salsa','con extra de chips','para llevar','sin azúcar','bien frío','sin maní'];
  motivos text[] := array['El cliente se fue','Error al tomar el pedido','Pidió otra cosa'];
  qr_mesas int; qr_insta int;
begin
  if c is null then raise exception 'No hay un cuaderno de negocio con ese nombre'; end if;
  select cm.usuario_id, mi.nombre into yo, minombre from cuaderno_miembros cm join miembros mi on mi.usuario_id = cm.usuario_id
   where cm.cuaderno_id = c and cm.permiso = 'propietario' limit 1;
  hoy := to_char(now() at time zone 'America/Bogota', 'YYYY-MM-DD');
  perform set_config('app.cuaderno', c::text, true);
  set local role finanzas_app;
  if exists (select 1 from productos) or exists (select 1 from pedidos) or exists (select 1 from movimientos) then
    raise exception 'El cuaderno ya tiene datos: no se carga el ejemplo';
  end if;
  perform setseed(0.42);

  -- Productos
  insert into productos (nombre, precio, grupo, icono, activo, orden) values
    ('Cono sencillo', 5000, 'Helados', 'ice-cream-cone', true, 0),
    ('Cono doble', 8000, 'Helados', 'ice-cream-cone', true, 1),
    ('Vaso 3 bolas', 11000, 'Helados', 'ice-cream-cone', true, 2),
    ('Copa Frozze', 16000, 'Helados', 'ice-cream-cone', true, 3),
    ('Paleta artesanal', 4500, 'Helados', 'ice-cream-cone', true, 4),
    ('Malteada clásica', 12000, 'Malteadas', 'cup-soda', true, 5),
    ('Malteada Oreo', 14000, 'Malteadas', 'cup-soda', true, 6),
    ('Frappé de café', 11000, 'Malteadas', 'coffee', true, 7),
    ('Malteada de mango (temporada)', 13000, 'Malteadas', 'cup-soda', false, 8),
    ('Waffle con helado', 15000, 'Postres', 'cookie', true, 9),
    ('Brownie con helado', 13000, 'Postres', 'cake', true, 10),
    ('Banana split', 17000, 'Postres', 'cake', true, 11),
    ('Agua', 3000, 'Bebidas', 'cup-soda', true, 12),
    ('Gaseosa', 4000, 'Bebidas', 'cup-soda', true, 13),
    ('Café americano', 3500, 'Bebidas', 'coffee', true, 14),
    ('Topping extra', 1500, 'Adiciones', 'candy', true, 15),
    ('Salsa de chocolate', 1000, 'Adiciones', 'candy', true, 16);
  select array_agg(id order by orden), array_agg(precio order by orden), array_agg(nombre order by orden)
    into ids, precios, nombres from productos where activo and grupo <> 'Adiciones';
  m := array_length(ids, 1);
  select id, precio into top_id, top_precio from productos where nombre = 'Topping extra';

  -- Pedidos del 1 al 27 de noviembre (viernes a domingo, más movimiento).
  -- Los dos últimos del 27 quedan por cobrar: uno fiado sin pagar y otro con un abono.
  for d in select g::date from generate_series('2026-11-01'::date, '2026-11-27'::date, interval '1 day') g loop
    n := case when extract(dow from d) in (0,5,6) then 14 + floor(random()*9)::int else 7 + floor(random()*7)::int end;
    select array_agg(x order by x) into tiempos
      from (select ((d + time '13:00') + random() * interval '510 minutes') at time zone 'America/Bogota' as x from generate_series(1, n)) s;
    for i in 1..n loop
      t := tiempos[i];
      num := num + 1;
      etiq := etiquetas[1 + floor(random()*array_length(etiquetas,1))::int];
      nota := '';
      dscto := case when random() < 0.06 then 1000 * (1 + floor(random()*2)::int) else 0 end;
      motivo := case when random() < 0.04 then motivos[1 + floor(random()*3)::int] else null end;
      if d = '2026-11-27' and i = n then etiq := 'Camilo (fiado)'; nota := 'Paga el lunes'; motivo := null;
      elsif d = '2026-11-27' and i = n - 1 then etiq := 'Mesa 4'; motivo := null;
      end if;
      insert into pedidos (numero, etiqueta, nota, descuento, cancelado, motivo_cancelacion, creado, creado_por, editado, editado_por)
        values (num, etiq, nota, dscto, motivo is not null, coalesce(motivo, ''), t, yo,
                case when motivo is not null then t + interval '5 minutes' end, case when motivo is not null then yo end)
        returning id into ped;
      usados := '{}'; subtotal := 0;
      k := case when random() < 0.45 then 1 when random() < 0.75 then 2 else 3 end;
      for j in 1..k loop
        tries := 0;
        loop
          idx := 1 + floor(random()*m)::int; tries := tries + 1;
          exit when not (idx = any(usados)) or tries > 10;
        end loop;
        usados := usados || idx;
        cant := case when random() < 0.75 then 1 else 2 end;
        insert into pedido_items (pedido_id, producto_id, nombre, precio, cantidad, nota, orden)
          values (ped, ids[idx], nombres[idx], precios[idx], cant,
                  case when random() < 0.08 then notas[1 + floor(random()*array_length(notas,1))::int] else '' end, j);
        subtotal := subtotal + precios[idx] * cant;
      end loop;
      if random() < 0.2 then
        insert into pedido_items (pedido_id, producto_id, nombre, precio, cantidad, nota, orden) values (ped, top_id, 'Topping extra', top_precio, 1, '', k + 1);
        subtotal := subtotal + top_precio;
      end if;
      total := greatest(subtotal - dscto, 0);
      r := random();
      v_medio := case when r < 0.55 then 'Efectivo' when r < 0.9 then 'Débito / transferencia' else 'Tarjeta de crédito' end;
      if d = '2026-11-27' and i = n then
        null; -- fiado: sin pagos
      elsif d = '2026-11-27' and i = n - 1 then
        insert into pedido_pagos (pedido_id, valor, medio, fecha, creado, creado_por) values (ped, least(5000, total), 'Efectivo', d::text, t + interval '10 minutes', yo);
      elsif motivo is null and total > 0 then
        insert into pedido_pagos (pedido_id, valor, medio, fecha, creado, creado_por) values (ped, total, v_medio, d::text, t + interval '12 minutes', yo);
      end if;
    end loop;
  end loop;

  -- Hoy: tres pedidos recientes, uno pagado y dos por cobrar (uno con abono)
  for j in 1..3 loop
    num := num + 1;
    t := now() - make_interval(mins => (array[50, 30, 12])[j]);
    insert into pedidos (numero, etiqueta, creado, creado_por) values (num, (array['Mesa 2','Para llevar','Mesa 5'])[j], t, yo) returning id into ped;
    insert into pedido_items (pedido_id, producto_id, nombre, precio, cantidad, nota, orden)
      select ped, id, nombre, precio, case when j = 2 then 2 else 1 end, '', 0 from productos where nombre = (array['Copa Frozze','Malteada Oreo','Waffle con helado'])[j];
    insert into pedido_items (pedido_id, producto_id, nombre, precio, cantidad, nota, orden)
      select ped, id, nombre, precio, 1, case when j = 3 then 'sin salsa' else '' end, 1 from productos where nombre = (array['Agua','Cono sencillo','Gaseosa'])[j];
    if j = 1 then
      insert into pedido_pagos (pedido_id, valor, medio, fecha, creado, creado_por) values (ped, 19000, 'Efectivo', hoy, t + interval '8 minutes', yo);
    elsif j = 2 then
      insert into pedido_pagos (pedido_id, valor, medio, fecha, creado, creado_por) values (ped, 15000, 'Débito / transferencia', hoy, t + interval '2 minutes', yo);
    end if;
  end loop;

  -- Ventas del día en Movimientos: un ingreso por día y medio de pago
  insert into movimientos (fecha, mes, tipo, descripcion, categoria, medio, valor, ventas_dia, creado, creado_por)
    select fecha, substr(fecha, 1, 7), 'ingreso', 'Ventas del día', 'Ventas', medio, sum(valor), true,
           least(now(), (fecha::date + time '22:00') at time zone 'America/Bogota'), yo
    from pedido_pagos group by fecha, medio;

  -- Gastos de noviembre
  insert into movimientos (fecha, mes, tipo, descripcion, categoria, medio, valor, creado, creado_por)
    select f, substr(f, 1, 7), 'egreso', dsc, cat, med, v, (f::date + time '10:00') at time zone 'America/Bogota', yo
    from (values
      ('2026-11-01', 'Arriendo del local', 'Arriendo', 'Débito / transferencia', 1800000),
      ('2026-11-03', 'Leche y crema', 'Insumos', 'Efectivo', 420000),
      ('2026-11-05', 'Recibo de la luz', 'Servicios', 'Débito / transferencia', 320000),
      ('2026-11-06', 'Recibo del agua', 'Servicios', 'Débito / transferencia', 95000),
      ('2026-11-10', 'Fruta', 'Insumos', 'Efectivo', 180000),
      ('2026-11-10', 'Internet', 'Servicios', 'Débito / transferencia', 89000),
      ('2026-11-12', 'Publicidad en Instagram', 'Otros gastos', 'Tarjeta de crédito', 60000),
      ('2026-11-15', 'Quincena Laura', 'Sueldos', 'Débito / transferencia', 650000),
      ('2026-11-15', 'Quincena Andrés', 'Sueldos', 'Débito / transferencia', 650000),
      ('2026-11-17', 'Conos, vasos y servilletas', 'Insumos', 'Efectivo', 260000),
      ('2026-11-20', 'Mantenimiento del congelador', 'Otros gastos', 'Efectivo', 140000),
      ('2026-11-21', 'Leche y crema', 'Insumos', 'Efectivo', 410000),
      ('2026-11-24', 'Toppings y salsas', 'Insumos', 'Débito / transferencia', 150000),
      ('2026-11-26', 'Fruta', 'Insumos', 'Efectivo', 165000)
    ) as g(f, dsc, cat, med, v);

  -- Carta: dirección y dos QR con escaneos (las páginas se suben desde la app)
  insert into cartas (slug, titulo, publicada) values ('frozze', 'Frozze', true) on conflict do nothing;
  insert into carta_qrs (nombre, codigo, creado) values ('Mesas', 'frzmesas7k', '2026-11-14 15:00-05') on conflict do nothing returning id into qr_mesas;
  insert into carta_qrs (nombre, codigo, creado) values ('Instagram', 'frzinsta3p', '2026-11-14 15:05-05') on conflict do nothing returning id into qr_insta;
  if qr_mesas is not null then
    insert into carta_escaneos (qr_id, cuaderno_id, dia, cantidad)
      select qr_mesas, c, g::date::text, 3 + floor(random()*12)::int from generate_series('2026-11-15'::date, '2026-11-28'::date, interval '1 day') g;
  end if;
  if qr_insta is not null then
    insert into carta_escaneos (qr_id, cuaderno_id, dia, cantidad)
      select qr_insta, c, g::date::text, floor(random()*7)::int from generate_series('2026-11-15'::date, '2026-11-28'::date, interval '1 day') g;
  end if;

  insert into actividad (usuario_id, nombre, tipo, accion, detalle)
    values (yo, coalesce(minombre, 'Alguien'), 'ajustes', 'cargó datos de ejemplo', 'Productos, pedidos de noviembre, gastos y carta');
end $$;
