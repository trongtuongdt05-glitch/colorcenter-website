begin;

alter table public.crm_orders
  add column if not exists order_code text,
  add column if not exists designer text not null default '',
  add column if not exists crew text not null default '',
  add column if not exists acceptance_day date,
  add column if not exists warranty_until date,
  add column if not exists advance bigint not null default 0 check (advance between 0 and 1000000000000),
  add column if not exists commission_pct numeric(5,2) not null default 0 check (commission_pct between 0 and 100);

create or replace function public.crm_assign_order_code() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.order_code is null then
    new.order_code := coalesce(nullif(trim(both '-' from regexp_replace(upper(translate(lower(new.title),
      'àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ',
      'aaaaaaaaaaaaaaaaaeeeeeeeeeeeiiiiiooooooooooooooooouuuuuuuuuuuyyyyyd')), '[^A-Z0-9]+', '-', 'g')), ''), 'DA')
      || '-' || upper(split_part(new.id::text, '-', 1));
  end if;
  return new;
end;
$$;

drop trigger if exists crm_orders_code on public.crm_orders;
create trigger crm_orders_code before insert or update on public.crm_orders
for each row execute function public.crm_assign_order_code();
update public.crm_orders set order_code = null where order_code is null;
alter table public.crm_orders alter column order_code set not null;

create table if not exists public.crm_expenses (
  id uuid primary key,
  order_id uuid not null references public.crm_orders(id),
  expense_day date not null,
  unit_price bigint not null check (unit_price between 1 and 1000000000000),
  quantity integer not null check (quantity between 1 and 10000),
  labor bigint not null check (labor >= 0),
  tax_pct numeric(5,2) not null check (tax_pct between 0 and 100),
  note text not null default '',
  check (unit_price * quantity <= 1000000000000),
  check (labor + round(unit_price * quantity * tax_pct / 100) <= unit_price * quantity)
);
create index if not exists crm_expenses_order_idx on public.crm_expenses(order_id);
alter table public.crm_expenses enable row level security;
revoke all on public.crm_expenses from public, anon, authenticated;
grant select, insert on public.crm_expenses to service_role;
notify pgrst, 'reload schema';
commit;
