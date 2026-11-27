-- Ingreso diario: un ingreso que llega por día (jornal, ventas, propinas). El valor de cada mes es
-- por_dia × los días del mes en que llega: todos los días, de lunes a viernes o de lunes a sábado.
-- Nulo = el ítem se presupuesta por mes, como siempre.
alter table rubros add column if not exists por_dia    double precision check (por_dia >= 0);
alter table rubros add column if not exists dias_cobro text check (dias_cobro in ('todos', 'lun-vie', 'lun-sab'));
