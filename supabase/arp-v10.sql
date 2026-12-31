begin;
create table if not exists public.arp_awards (
 id uuid primary key, batch uuid not null, project uuid not null references public.arp_projects,
 employee uuid not null references public.arp_staff_rates, employee_name text not null,
 duty text not null check(duty in ('lead','crew','other')), day date not null,
 gross bigint not null check(gross>0), tax bigint not null check(tax between 0 and gross),
 method text not null check(method in ('none','percent','fixed')), tax_input numeric not null,
 basis bigint not null, reserve bigint not null, note text not null, author uuid not null,
 created_at timestamptz not null default now(),voided boolean not null default false,reason text,void_by uuid,void_at timestamptz,
 unique(batch,employee)
);
alter table public.arp_awards enable row level security;
revoke all on public.arp_awards from public,anon,authenticated;
grant select on public.arp_awards to service_role;
alter table public.arp_pay_changes add column if not exists award_id uuid references public.arp_awards;
alter table public.arp_pay_changes add column if not exists salary_tax boolean not null default false;
create unique index if not exists arp_monthly_tax on public.arp_pay_changes(employee,(date_trunc('month',day::timestamp))) where salary_tax and not voided;
create unique index if not exists arp_award_kind on public.arp_pay_changes(award_id,kind) where award_id is not null;
create index if not exists arp_award_project on public.arp_awards(project,day);
create index if not exists arp_ledger_project on public.arp_events(project,kind) where not cancelled;
create index if not exists arp_clock_day on public.arp_events(day,author) where kind='shift' and not cancelled;
create index if not exists arp_stock_item on public.arp_events(item,created_at) where item is not null and not cancelled;
create or replace view public.arp_margins as
with totals as (select project,
coalesce(sum(amount) filter(where kind in ('order','change')),0) sales,
coalesce(sum(amount) filter(where kind='receipt'),0) paid,
coalesce(sum(amount) filter(where kind='expense'),0) direct,
coalesce(sum(amount) filter(where kind='stockout'),0) material,
coalesce(sum(amount) filter(where kind='shift' and approved),0) labor,
count(*) filter(where kind='shift' and not approved) pending
from public.arp_events where not cancelled group by project),
aw as(select project,sum(gross) gross,sum(tax) tax from public.arp_awards where not voided group by project)
select p.id,p.code,p.title,p.due,c.name customer,coalesce(t.sales,0) sales,coalesce(t.paid,0) paid,
coalesce(t.direct,0) direct,coalesce(t.material,0) material,coalesce(t.labor,0) labor,coalesce(t.pending,0) pending,
coalesce(a.gross,0) gross,coalesce(a.tax,0) tax
from public.arp_projects p join public.arp_contacts c on c.id=p.customer left join totals t on t.project=p.id left join aw a on a.project=p.id;
revoke all on public.arp_margins from public,anon,authenticated;
grant select on public.arp_margins to service_role;

-- Only the controlled procedure may change a linked pair.
create or replace function public.arp_pair_guard() returns trigger language plpgsql set search_path=public,pg_temp as $$
begin
 if (new.award_id is not null or (tg_op='UPDATE' and old.award_id is not null))
 and current_user<>pg_get_userbyid((select proowner from pg_proc where oid='public.arp_allocate(jsonb)'::regprocedure))
 then raise exception 'linked award';end if;
 return new;
end $$;
create or replace function public.arp_allocate(payload jsonb) returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare
 j uuid:=(payload->>'project')::uuid; b uuid:=(payload->>'batch')::uuid; actor uuid:=(payload->>'actor')::uuid;
 d date:=(payload->>'day')::date; memo text:=trim(payload->>'note'); hold bigint:=(payload->>'reserve')::bigint;
 rowdata arp_margins%rowtype; line jsonb; person uuid; nm text; amt bigint; taxamt bigint; val numeric; mode text; rolekey text;
 aid uuid; available bigint; used numeric:=0; prefix text;
begin
 if actor is null or b is null or j is null or coalesce(length(memo),0) not between 1 and 240 then raise exception 'missing';end if;
 perform 1 from arp_projects where id=j for update;
 if not found then raise exception 'unknown';end if;
 if payload->>'op'='void' then
  update arp_awards set voided=true,reason=memo,void_by=actor,void_at=now() where batch=b and project=j and not voided;
  if not found then raise exception 'stale';end if;
  update arp_pay_changes set voided=true,void_by=actor,reason=memo where award_id in (select id from arp_awards where batch=b and project=j) and not voided;
  return;
 end if;
 if (payload->>'op') is distinct from 'post' or d is null or d>(now() at time zone 'Asia/Ho_Chi_Minh')::date or hold is null or hold<0 or coalesce(jsonb_array_length(payload->'rows'),0) not between 1 and 100 then raise exception 'invalid';end if;
 if exists(select 1 from arp_awards where batch=b) then raise exception 'duplicate';end if;
 select * into strict rowdata from arp_margins where id=j;
 available:=least(rowdata.sales,rowdata.paid)-rowdata.material-rowdata.direct-rowdata.labor-rowdata.gross-hold;
 if rowdata.pending>0 or available<=0 or available is distinct from (payload->>'basis')::bigint then raise exception 'refresh';end if;
 prefix:='DA-'||rowdata.code||' · '||left(rowdata.title,70);
 for line in select value from jsonb_array_elements(payload->'rows') loop
  person:=(line->>'employee')::uuid; amt:=(line->>'gross')::bigint; rolekey:=line->>'duty';
  select name into strict nm from arp_staff_rates where id=person;
  if rolekey='crew' and not exists(select 1 from arp_events where project=j and kind='shift' and author=person and approved and not cancelled) then raise exception 'crew';end if;
  val:=(line->>'input')::numeric;mode:=line->>'method';
  if val is null or val<0 or amt is null or amt<=0 then raise exception 'value';end if;
  if mode='none' and val=0 then taxamt:=0;
  elsif mode='percent' and val<=100 and round(val,2)=val then taxamt:=round(amt*val/100);
  elsif mode='fixed' and val=round(val) and val<=amt then taxamt:=val;
  else raise exception 'tax';end if;
  used:=used+amt;
  if used>available then raise exception 'limit';end if;
  aid:=gen_random_uuid();
  insert into arp_awards(id,batch,project,employee,employee_name,duty,day,gross,tax,method,tax_input,basis,reserve,note,author)
  values(aid,b,j,person,nm,rolekey,d,amt,taxamt,mode,val,available,hold,memo,actor);
  insert into arp_pay_changes(id,employee,employee_name,day,kind,amount,note,author,award_id)
  values(gen_random_uuid(),person,nm,d,'bonus',amt,'Hoa hồng · '||prefix,actor,aid);
  if taxamt>0 then
   insert into arp_pay_changes(id,employee,employee_name,day,kind,amount,note,author,award_id)
   values(gen_random_uuid(),person,nm,d,'deduct',taxamt,'TNCN hoa hồng · '||prefix,actor,aid);
  end if;
 end loop;
end $$;
revoke all on function public.arp_allocate(jsonb) from public,anon,authenticated;
grant execute on function public.arp_allocate(jsonb) to service_role;
drop trigger if exists arp_award_pair on public.arp_pay_changes;
create trigger arp_award_pair before insert or update on public.arp_pay_changes for each row execute function public.arp_pair_guard();
notify pgrst,'reload schema';
commit;
