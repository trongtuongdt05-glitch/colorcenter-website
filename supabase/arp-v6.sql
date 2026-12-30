begin;
create table if not exists public.arp_staff_rates(
 id uuid primary key, name text not null, department text not null,
 rate bigint not null check(rate>0),ot_rate bigint not null check(ot_rate>0),
 allowance bigint not null default 0 check(allowance>=0), editor uuid not null);
create table if not exists public.arp_pay_changes(
 id uuid primary key,employee uuid not null,employee_name text not null,
 day date not null,kind text not null check(kind in ('bonus','extra','deduct','advance')),
 amount bigint not null check(amount>0),note text not null,author uuid not null,
 created_at timestamptz default now(),voided boolean not null default false,void_by uuid,reason text);
create table if not exists public.arp_pay_periods(
 id uuid primary key, seq bigint generated always as identity unique,period date not null check(extract(day from period)=1),
 locked boolean not null,author uuid not null,actor text not null,note text not null, created_at timestamptz default now());
create table if not exists public.arp_supplier_payments(
 id uuid primary key,supplier uuid not null references public.arp_contacts,
 day date not null,amount bigint not null check(amount>0),note text not null,author uuid not null,
 created_at timestamptz default now(),voided boolean not null default false,void_by uuid,reason text);
create index if not exists arp_period_idx on public.arp_pay_periods(period,seq desc);
create index if not exists arp_supplier_idx on public.arp_supplier_payments(supplier);
create index if not exists arp_changes_idx on public.arp_pay_changes(employee,day);
do $$ declare t text;begin
 foreach t in array array['arp_staff_rates','arp_pay_periods','arp_pay_changes','arp_supplier_payments'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public,anon,authenticated',t);
 execute format('grant select,insert on public.%I to service_role',t);
 end loop;
end $$;
grant update on public.arp_staff_rates to service_role;
grant update(voided,void_by,reason) on public.arp_supplier_payments,public.arp_pay_changes to service_role;
grant usage,select on sequence public.arp_pay_periods_seq_seq to service_role;
create or replace function public.arp_period_guard() returns trigger language plpgsql set search_path=public,pg_temp as $$
declare m date; closed boolean;
begin
 if tg_table_name='arp_events' then
  if new.kind<>'shift' then return new;end if;
 end if;
 if tg_table_name='arp_pay_periods' then m:=new.period;else m:=date_trunc('month',new.day)::date;end if;
 perform pg_advisory_xact_lock(6051,m-date '2000-01-01');
 select locked into closed from arp_pay_periods where period=m order by seq desc limit 1;
 if tg_table_name='arp_pay_periods' then
  if new.locked=coalesce(closed,false) then raise exception 'stale period';end if;
  if new.locked and exists(select 1 from arp_events where kind='shift' and not cancelled and not approved and day>=m and day<m+interval '1 month') then raise exception 'pending shifts';end if;
 elsif closed then raise exception 'payroll locked';
 end if;
 return new;
end $$;
drop trigger if exists arp_guard_changes on public.arp_pay_changes;
create trigger arp_guard_changes before insert or update on public.arp_pay_changes for each row execute function public.arp_period_guard();
drop trigger if exists arp_guard_shift on public.arp_events;
create trigger arp_guard_shift before insert or update on public.arp_events for each row execute function public.arp_period_guard();
drop trigger if exists arp_guard_period on public.arp_pay_periods;
create trigger arp_guard_period before insert on public.arp_pay_periods for each row execute function public.arp_period_guard();
create or replace function public.arp_supplier_guard() returns trigger language plpgsql set search_path=public,pg_temp as $$
declare imported numeric;paid numeric;
begin
 perform pg_advisory_xact_lock(6052,hashtext(new.supplier::text));
 select sum(amount) into imported from arp_events where supplier=new.supplier and kind='stockin' and not cancelled;
 select sum(amount) into paid from arp_supplier_payments where supplier=new.supplier and not voided;
 if new.amount+coalesce(paid,0)>coalesce(imported,0) then raise exception 'excess supplier payment';end if;
 return new;
end $$;
drop trigger if exists arp_check_payment on public.arp_supplier_payments;
create trigger arp_check_payment before insert on public.arp_supplier_payments for each row execute function public.arp_supplier_guard();
commit;
