begin;
create or replace view public.crm_employee_wallet_entries with (security_invoker=true) as
select s.id::text || ':' || a.ordinality::text as id,e.id as employee_id,s.id as sheet_id,s.order_id,
       (a.item->>'day')::date as entry_day,(a.item->>'amount')::bigint as amount,
       'advance'::text as kind,coalesce(a.item->>'note','') as note,coalesce(a.item->>'fundCode','') as fund_code
from public.crm_expense_sheets s
cross join lateral jsonb_array_elements(coalesce(s.details->'advances','[]'::jsonb)) with ordinality a(item,ordinality)
join public.crm_employees e on e.id::text=a.item->>'employeeId'
union all
select r.id::text,r.employee_id,null::uuid,null::uuid,r.entry_day,r.amount,'return',r.note,''
from public.crm_employee_cash_returns r
union all
select s.id::text || ':payment',e.id,s.id,s.order_id,s.expense_day,
       (s.details->'payment'->>'amount')::bigint,
       case when s.details->'payment'->>'source' = 'advance' then 'spend' else 'personal' end,
       ''::text,''::text
from public.crm_expense_sheets s
join public.crm_employees e on e.id::text=s.details->'payment'->>'employeeId'
where s.details->'payment'->>'source' in ('advance','employee')
  and (s.details->'payment'->>'amount')::bigint > 0;
revoke all on public.crm_employee_wallet_entries from public,anon,authenticated;
grant select on public.crm_employee_wallet_entries to service_role;
create or replace view public.crm_employee_wallet_balances with (security_invoker=true) as
select employee_id as id,
       sum(case kind when 'advance' then amount when 'spend' then -amount when 'return' then -amount else 0 end)::bigint as balance
from public.crm_employee_wallet_entries
group by employee_id;
revoke all on public.crm_employee_wallet_balances from public,anon,authenticated;
grant select on public.crm_employee_wallet_balances to service_role;
notify pgrst, 'reload schema';
commit;
