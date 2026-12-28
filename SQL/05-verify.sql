select 'Negative wallets' as check_name,count(*) as issues from public.crm_employee_wallet_balances where balance<0
union all select 'Missing or mismatched attendance sheets',count(*) from public.crm_daily_shifts a left join public.crm_expense_sheets s on s.id=a.id
where s.details->>'attendanceId' is distinct from a.id::text or a.order_id<>s.order_id or a.work_day<>s.expense_day
union all select 'Overlapping shifts',count(*) from (
select work_day+start_time as t, max(work_day+end_time+case when end_time<start_time then interval '1 day' else interval '0' end)
over(partition by employee_id order by work_day,start_time,id rows between unbounded preceding and 1 preceding) as prev
from public.crm_daily_shifts) q where t<prev
union all select 'Invalid regular minutes',count(*) from public.crm_daily_shifts where regular_minutes is null or regular_minutes not between 0 and least(work_minutes,480);
