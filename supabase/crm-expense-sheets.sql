begin;
create table if not exists public.crm_expense_sheets (
  id uuid primary key,
  order_id uuid not null references public.crm_orders(id),
  expense_day date not null,
  revision integer not null default 0 check (revision >= 0),
  details jsonb not null check (jsonb_typeof(details) = 'object')
);
create index if not exists crm_expense_sheets_order_idx on public.crm_expense_sheets(order_id);
create index if not exists crm_expense_sheets_day_idx on public.crm_expense_sheets(expense_day);
alter table public.crm_expense_sheets enable row level security;
revoke all on public.crm_expense_sheets from public, anon, authenticated;
grant select, insert, update, delete on public.crm_expense_sheets to service_role;
notify pgrst, 'reload schema';
commit;
