begin;
create or replace function public.cc6_wallet() returns trigger language plpgsql set search_path='' as $$
declare before_data jsonb; after_data jsonb; emp uuid; bal bigint; ids uuid[];
begin
 if tg_table_name='crm_employee_cash_returns' then ids:=array[new.employee_id];
 else
  if tg_op<>'INSERT' then before_data:=old.details; end if;
  if tg_op<>'DELETE' then after_data:=new.details; end if;
  select array_agg(distinct token::uuid) into ids from (
   select item->>'employeeId' token from unnest(array[before_data,after_data]) val
    cross join lateral jsonb_array_elements(val->'advances') item
   union select val#>>'{payment,employeeId}' from unnest(array[before_data,after_data]) val
    where val#>>'{payment,source}'='advance') q where nullif(token,'') is not null;
 end if;
 for emp in select distinct unnest(ids) order by 1 loop
  perform pg_advisory_xact_lock(61929,hashtext(emp::text));
  select balance into bal from public.crm_employee_wallet_balances where id=emp;
  if bal<0 then raise exception 'insufficient wallet balance' using errcode='CC006'; end if;
 end loop;
 return null;
end $$;
revoke all on function public.cc6_wallet() from public,anon,authenticated;
drop trigger if exists cc6_return on public.crm_employee_cash_returns;
create trigger cc6_return after insert on public.crm_employee_cash_returns for each row execute function public.cc6_wallet();
drop trigger if exists cc6_balance on public.crm_expense_sheets;
create trigger cc6_balance after insert or update or delete on public.crm_expense_sheets for each row execute function public.cc6_wallet();
select balance from public.crm_employee_wallet_balances limit 0;
notify pgrst,'reload schema';
commit;
