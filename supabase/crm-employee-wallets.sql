begin;
alter table public.crm_employees add column if not exists archived_at timestamptz;
alter table public.crm_materials add column if not exists archived_at timestamptz;

create table if not exists public.crm_employee_cash_returns (
  id uuid primary key,
  employee_id uuid not null references public.crm_employees(id),
  entry_day date not null,
  amount bigint not null check (amount between 1 and 1000000000000),
  note text not null default '',
  created_at timestamptz not null default now()
);
alter table public.crm_employee_cash_returns enable row level security;
revoke all on public.crm_employee_cash_returns from public,anon,authenticated;
grant select,insert on public.crm_employee_cash_returns to service_role;

create or replace view public.crm_employee_wallet_entries with (security_invoker=true) as
select s.id::text || ':' || a.ordinality::text as id,e.id as employee_id,s.id as sheet_id,s.order_id,
       (a.item->>'day')::date as entry_day,(a.item->>'amount')::bigint as amount,
       'advance'::text as kind,coalesce(a.item->>'note','') as note,coalesce(a.item->>'fundCode','') as fund_code
from public.crm_expense_sheets s
cross join lateral jsonb_array_elements(coalesce(s.details->'advances','[]'::jsonb)) with ordinality a(item,ordinality)
join public.crm_employees e on e.id::text=a.item->>'employeeId'
union all
select r.id::text,r.employee_id,null::uuid,null::uuid,r.entry_day,r.amount,'return',r.note,''
from public.crm_employee_cash_returns r;
revoke all on public.crm_employee_wallet_entries from public,anon,authenticated;
grant select on public.crm_employee_wallet_entries to service_role;
notify pgrst, 'reload schema';
commit;
