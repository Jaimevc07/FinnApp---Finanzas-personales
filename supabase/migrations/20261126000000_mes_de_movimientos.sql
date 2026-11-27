-- Mes del presupuesto en que cuenta un movimiento (AAAA-MM), aparte de su fecha real.
-- Así un sueldo que llega el 25 Nov puede contar para Dic. La tarjeta de crédito sigue usando la fecha
-- (corte y pago dependen del día de la compra).
alter table movimientos add column if not exists mes text;
update movimientos set mes = substr(fecha, 1, 7) where mes is null;

-- Si no llega el mes (versiones viejas de la app), se toma el de la fecha.
create or replace function movimientos_mes_por_defecto() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.mes is null or new.mes = '' then new.mes := substr(new.fecha, 1, 7); end if;
  return new;
end $$;
drop trigger if exists movimientos_mes_por_defecto on movimientos;
create trigger movimientos_mes_por_defecto before insert or update on movimientos
  for each row execute function movimientos_mes_por_defecto();

alter table movimientos alter column mes set not null;
alter table movimientos drop constraint if exists movimientos_mes_formato;
alter table movimientos add constraint movimientos_mes_formato check (mes ~ '^\d{4}-\d{2}$');
create index if not exists idx_movimientos_mes on movimientos(mes);
