begin;

alter table public.crm_expenses
  add column if not exists width_m numeric(7,3),
  add column if not exists height_m numeric(7,3),
  drop constraint if exists crm_expenses_check,
  drop constraint if exists crm_expenses_check1,
  drop constraint if exists crm_expenses_dimensions_check,
  drop constraint if exists crm_expenses_amounts_check;

alter table public.crm_expenses
  add column if not exists gross_amount numeric generated always as (
    round(unit_price * case
      when width_m is not null then width_m * height_m
      else quantity::numeric
    end)
  ) stored;

alter table public.crm_expenses
  add constraint crm_expenses_dimensions_check check (
    (width_m is null and height_m is null)
    or (width_m is not null and height_m is not null
      and width_m > 0 and width_m <= 1000 and height_m > 0 and height_m <= 1000)
  ),
  add constraint crm_expenses_amounts_check check (
    gross_amount between 1 and 1000000000000
    and labor + round(gross_amount * tax_pct / 100) <= gross_amount
  );

notify pgrst, 'reload schema';
commit;
