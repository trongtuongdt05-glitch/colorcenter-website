begin;
create table if not exists public.cc_finance(
 id uuid primary key, day date not null, actor uuid not null,
 kind text not null check(kind in ('opening','overhead','inflow','outflow','vatOut','vatIn','refund','tax')),
 amount bigint not null check(amount between 1 and 1000000000000),
 ref text not null check(length(trim(ref)) between 1 and 80), note text not null check(length(trim(note)) between 1 and 250),
 project uuid references public.crm_orders(id), sheet uuid references public.crm_expense_sheets(id),
 reversal uuid unique references public.cc_finance(id), created_at timestamptz not null default now(),
 check((kind='vatOut')=(project is not null)),check((kind in ('vatIn','refund'))=(sheet is not null))
);
alter table public.cc_finance enable row level security;
revoke all on public.cc_finance from public,anon,authenticated,service_role;
grant select,insert on public.cc_finance to service_role;
create unique index if not exists cc_finance_ref on public.cc_finance(kind,lower(trim(ref))) where reversal is null;
create index if not exists cc_finance_sheet on public.cc_finance(sheet);
create or replace function public.cc_finance_guard() returns trigger language plpgsql set search_path='' as $$
declare prior public.cc_finance%rowtype; d jsonb; cap numeric; used numeric;
begin
 if new.reversal is not null then
  select * into strict prior from public.cc_finance where id=new.reversal;
  if prior.reversal is not null or (prior.kind,prior.sheet,prior.project,prior.amount,prior.day) is distinct from
  (new.kind,new.sheet,new.project,new.amount,new.day) then raise exception 'invalid reversal'; end if;
 end if;
 if new.sheet is not null and new.reversal is null then
  select details into strict d from public.crm_expense_sheets where id=new.sheet for update;
  if new.kind='refund' then
   if coalesce(d#>>'{payment,source}','')<>'employee' then raise exception 'not personal'; end if;
   cap:=(d#>>'{payment,amount}')::numeric;
  else
   select round(sum(round((m->>'quantity')::numeric*(m->>'unitPrice')::numeric))*(d->>'vat')::numeric/100)
     into cap from jsonb_array_elements(d->'materials') m;
  end if;
  select sum(case when reversal is null then amount else -amount end) into used from public.cc_finance where sheet=new.sheet and kind=new.kind;
  if new.amount+coalesce(used,0)>coalesce(cap,0) then raise exception 'above limit'; end if;
 end if;
 return new;
end $$;
create or replace function public.cc_check_sheet() returns trigger language plpgsql set search_path='' as $$
begin
 if exists(select 1 from public.cc_finance where sheet=old.id group by kind having sum(case when reversal is null then amount else -amount end)>0)
 then raise exception 'reverse finance entries first'; end if;
 return new;
end $$;
revoke all on function public.cc_finance_guard(),public.cc_check_sheet() from public,anon,authenticated;
drop trigger if exists cc_finance_guard on public.cc_finance;
create trigger cc_finance_guard before insert on public.cc_finance for each row execute function public.cc_finance_guard();
drop trigger if exists cc_check_sheet on public.crm_expense_sheets;
create trigger cc_check_sheet before update of details,order_id,expense_day on public.crm_expense_sheets for each row execute function public.cc_check_sheet();
notify pgrst,'reload schema';
commit;
