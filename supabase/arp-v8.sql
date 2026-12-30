begin;
alter table public.arp_events add column if not exists clock_in time,add column if not exists clock_out time,add column if not exists pause_minutes integer not null default 0,add column if not exists ot_minutes integer not null default 0;
alter table public.arp_events alter column rate type numeric,alter column ot_rate type numeric;
alter table public.arp_staff_rates alter column rate type numeric,alter column ot_rate type numeric;
update public.arp_staff_rates set ot_rate=rate*1.5 where ot_rate<>rate*1.5;
create or replace function public.arp_profile_rate() returns trigger language plpgsql as $$
begin new.ot_rate:=new.rate*1.5;return new;end $$;
drop trigger if exists arp_rate8 on public.arp_staff_rates;
create trigger arp_rate8 before insert or update on public.arp_staff_rates for each row execute function public.arp_profile_rate();
create or replace function public.arp_check_event() returns trigger language plpgsql set search_path=public,pg_temp as $$
declare balance numeric; stock numeric; cost numeric; signed boolean;
begin
 if new.kind<>'stockin' then
  perform 1 from arp_projects where id=new.project for update;
  if not found then raise exception 'project';end if;
 end if;
 if new.kind='shift' then
  perform pg_advisory_xact_lock(hashtext(new.author::text));
  if new.clock_in is not null then
   if new.clock_out is null or new.clock_out<=new.clock_in or new.pause_minutes<0 or new.ot_minutes<0 or extract(epoch from (new.clock_out-new.clock_in))/60<=new.pause_minutes or extract(epoch from (new.clock_out-new.clock_in))/60<new.pause_minutes+new.ot_minutes then raise exception 'invalid clock';end if;
   if exists(select 1 from arp_events where kind='shift' and author=new.author and day=new.day and not cancelled and clock_in<new.clock_out and clock_out>new.clock_in) then raise exception 'overlap';end if;
   new.qty:=(extract(epoch from (new.clock_out-new.clock_in))/60-new.pause_minutes-new.ot_minutes)/60;
   new.overtime:=new.ot_minutes::numeric/60;
  end if;
  if new.qty<0 or new.qty+new.overtime<=0 or round(new.qty+new.overtime+(select coalesce(sum(qty+overtime),0) from arp_events where kind='shift' and not cancelled and author=new.author and day=new.day),9)>24 then raise exception 'hours';end if;
 elsif new.kind='order' then
  select total into strict new.amount from arp_quotes where id=new.quote and project_id=new.project and state='Đã duyệt';
 elsif new.kind in ('sign','change','receipt') then
  select sum(case when kind='receipt' then -amount else amount end),bool_or(kind='sign') into balance,signed from arp_events where project=new.project and not cancelled and kind in ('order','change','sign','receipt');
  if balance is null or (new.kind='change' and (not signed or balance+new.amount<0)) or (new.kind='receipt' and new.amount>balance) then raise exception 'balance';end if;
 elsif new.kind in ('stockin','stockout') then
  perform 1 from arp_items where id=new.item for update;
  if not found or new.qty<=0 then raise exception 'item';end if;
  if new.kind='stockin' then
   if not exists(select 1 from arp_contacts where id=new.supplier and kind='supplier') then raise exception 'supplier';end if;
  else
   select coalesce(sum(case when kind='stockin' then qty else -qty end),0),sum(case when kind='stockin' then amount else -amount end) into stock,cost from arp_events where not cancelled and item=new.item;
   if stock<new.qty then raise exception 'stock';end if;
   new.amount:=round(cost*new.qty/stock);
  end if;
 end if;
 return new;
end $$;
create or replace function public.arp_revise(payload jsonb) returns void language plpgsql set search_path=public,pg_temp as $$
declare r arp_events; updated arp_events; op text:=payload->>'op'; val bigint; allowed numeric;
begin
 select * into strict r from arp_events where id=(payload->>'id')::uuid for update;
 if r.cancelled or r.revision is distinct from (payload->>'revision')::integer or length(trim(payload->>'reason'))=0 then raise exception 'stale'; end if;
 perform 1 from arp_projects where id=r.project for update;
 if op='approve' and r.kind='shift' and not r.approved then
  r.rate:=(payload->>'day_rate')::bigint/8.0;r.ot_rate:=r.rate*1.5;r.allowance:=(payload->>'allowance')::bigint;
  if r.rate<=0 or r.ot_rate<0 or (r.overtime>0 and r.ot_rate=0) or r.allowance<0 then raise exception 'rate';end if;
  val:=round(case when r.clock_in is null then r.qty*r.rate+r.overtime*r.ot_rate else (extract(epoch from (r.clock_out-r.clock_in))/60-r.pause_minutes+r.ot_minutes*0.5)*r.rate/60 end)+r.allowance;
  update arp_events set rate=r.rate,ot_rate=r.ot_rate,allowance=r.allowance,amount=val,approved=true,revision=revision+1 where id=r.id returning * into updated;
  r.rate:=0;r.ot_rate:=0;r.allowance:=0;
 elsif op='cancel' and r.kind in ('receipt','expense','shift') then
  update arp_events set cancelled=true,revision=revision+1 where id=r.id returning * into updated;
 elsif op='edit' and r.kind in ('receipt','expense') then
  val:=(payload->>'amount')::bigint;
  if val<=0 or length(trim(payload->>'note'))=0 then raise exception 'invalid';end if;
  if r.kind='receipt' then
   select sum(case when kind='receipt' then -amount else amount end) into allowed from arp_events where project=r.project and not cancelled and kind in ('order','change','receipt') and id<>r.id;
   if val>allowed then raise exception 'excess';end if;
  end if;
  update arp_events set amount=val,note=payload->>'note',revision=revision+1 where id=r.id returning * into updated;
 else raise exception 'unsupported';end if;
 insert into arp_audit(actor,person,operation,reason,event_id,before_row,after_row)
 values((payload->>'actor')::uuid,payload->>'person',op,payload->>'reason',r.id,to_jsonb(r),to_jsonb(updated));
end $$;
revoke all on function public.arp_revise(jsonb) from public,anon,authenticated;
grant execute on function public.arp_revise(jsonb) to service_role;
create table if not exists public.arp_stages(
 id uuid primary key, project uuid not null references public.arp_projects, stage text not null,
 due date not null,owner_name text not null,note text not null,actor text not null,author uuid not null,created_at timestamptz not null default clock_timestamp());
alter table public.arp_stages enable row level security;
revoke all on public.arp_stages from public,anon,authenticated;
grant select,insert on public.arp_stages to service_role;
grant update(qty) on public.arp_events to service_role;
create or replace function public.arp_stock8(payload jsonb) returns void language plpgsql set search_path=public,pg_temp as $$
declare r arp_events; updated arp_events; n numeric; val bigint; stock numeric; cost numeric; paid numeric; imported numeric;
 op text:=payload->>'op';
begin
 select * into strict r from arp_events where id=(payload->>'id')::uuid for update;
 if r.kind not in ('stockin','stockout') or r.cancelled or r.revision is distinct from (payload->>'revision')::int or op not in ('cancel','edit') or coalesce(trim(payload->>'reason'),'')='' then raise exception 'stale';end if;
 perform 1 from arp_items where id=r.item for update;
 if exists(select 1 from arp_events where item=r.item and not cancelled and id<>r.id and created_at>=r.created_at) then raise exception 'newer slip';end if;
 if op='edit' then
  n:=(payload->>'qty')::numeric;
  if n<=0 or coalesce(trim(payload->>'note'),'')='' then raise exception 'qty';end if;
  if r.kind='stockout' then
   select coalesce(sum(case when kind='stockin' then qty else -qty end),0),sum(case when kind='stockin' then amount else -amount end) into stock,cost from arp_events where item=r.item and not cancelled and id<>r.id;
   if n>stock then raise exception 'stock';end if;
   val:=round(cost*n/stock);
  else
   val:=(payload->>'amount')::bigint;
   if val<=0 then raise exception 'amount';end if;
  end if;
 end if;
 if r.kind='stockin' then
  perform pg_advisory_xact_lock(6052,hashtext(r.supplier::text));
  select coalesce(sum(amount),0) into paid from arp_supplier_payments where supplier=r.supplier and not voided;
  select coalesce(sum(amount),0) into imported from arp_events where supplier=r.supplier and not cancelled and id<>r.id and kind='stockin';
  if paid>imported+coalesce(val,0) then raise exception 'already paid';end if;
 end if;
 update arp_events set cancelled=(op='cancel'),qty=coalesce(n,qty),amount=coalesce(val,amount),note=case when op='edit' then payload->>'note' else note end,revision=revision+1 where id=r.id returning * into updated;
 insert into arp_audit(actor,person,operation,reason,event_id,before_row,after_row) values((payload->>'actor')::uuid,payload->>'person',op,payload->>'reason',r.id,to_jsonb(r),to_jsonb(updated));
end $$;
revoke all on function public.arp_stock8(jsonb) from public,anon,authenticated;
grant execute on function public.arp_stock8(jsonb) to service_role;
commit;
