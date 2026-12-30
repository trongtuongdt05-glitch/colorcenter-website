begin;
create table if not exists public.arp_contacts(
 id uuid primary key default gen_random_uuid(), kind text not null check(kind in ('customer','supplier')),
 name text not null, phone text, address text, author uuid not null, created_at timestamptz default now());
create table if not exists public.arp_projects(
 id uuid primary key default gen_random_uuid(), code bigint generated always as identity unique,
 customer uuid not null references public.arp_contacts, title text not null, address text, due date not null,
 author uuid not null, created_at timestamptz default now());
create table if not exists public.arp_quotes (
 id bigint generated always as identity primary key,
 data jsonb not null,
 total bigint not null check(total>=0),
 state text not null default 'Nháp' check(state in ('Nháp','Chờ duyệt','Đã duyệt','Trả lại')),
 author uuid not null, reviewer uuid, reviewed_at timestamptz,
 created_at timestamptz not null default now()
);
-- Preserve old UUIDs as historical metadata only.
alter table public.arp_quotes drop constraint if exists arp_quotes_order_id_fkey;
alter table public.arp_quotes add column if not exists project_id uuid references public.arp_projects;
create table if not exists public.arp_items(
 id uuid primary key default gen_random_uuid(), name text unique not null, unit text not null,
 minimum numeric not null check(minimum>=0),author uuid not null);
create table if not exists public.arp_events(
 id uuid primary key, created_at timestamptz default now(),author uuid not null,actor text not null,
 kind text not null check(kind in ('order','sign','change','receipt','expense','stockin','stockout','shift')),
 project uuid references public.arp_projects, quote bigint unique references public.arp_quotes,
 item uuid references public.arp_items,supplier uuid references public.arp_contacts,
 qty numeric not null default 0, amount bigint not null default 0, note text not null, day date not null,
 check(kind='change' or amount>=0));
create unique index if not exists arp_single on public.arp_events(project,kind) where kind in ('order','sign');
alter table public.arp_events
 add column if not exists cancelled boolean not null default false,
 add column if not exists revision integer not null default 0,
 add column if not exists overtime numeric not null default 0 check(overtime between 0 and 24),
 add column if not exists rate bigint not null default 0,
 add column if not exists ot_rate bigint not null default 0,
 add column if not exists allowance bigint not null default 0,
 add column if not exists approved boolean not null default false;
drop index if exists public.arp_shift;
create unique index arp_shift on public.arp_events(project,author,day) where kind='shift' and not cancelled;
create index if not exists arp_ev_item on public.arp_events(item);
create index if not exists arp_ev_project on public.arp_events(project);
create or replace function public.arp_check_event() returns trigger language plpgsql set search_path=public,pg_temp as $$
declare balance numeric; stock numeric; cost numeric; signed boolean;
begin
 if new.kind<>'stockin' then
  perform 1 from arp_projects where id=new.project for update;
  if not found then raise exception 'project';end if;
 end if;
 if new.kind='shift' then
  perform pg_advisory_xact_lock(hashtext(new.author::text));
  if new.qty<=0 or new.qty+new.overtime+(select coalesce(sum(qty+overtime),0) from arp_events where kind='shift' and not cancelled and author=new.author and day=new.day)>24 then raise exception 'hours';end if;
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
   select coalesce(sum(case when kind='stockin' then qty else -qty end),0),sum(case when kind='stockin' then amount else -amount end) into stock,cost from arp_events where item=new.item;
   if stock<new.qty then raise exception 'stock';end if;
   new.amount:=round(cost*new.qty/stock);
  end if;
 end if;
 return new;
end $$;
drop trigger if exists arp_validate on public.arp_events;
create trigger arp_validate before insert on public.arp_events for each row execute function public.arp_check_event();
do $$ declare t text;begin
 foreach t in array array['arp_contacts','arp_projects','arp_items','arp_quotes','arp_events'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public,anon,authenticated',t);
 execute format('grant select,insert on public.%I to service_role',t);
 end loop;
end $$;
grant update(title) on public.arp_projects to service_role;
grant update(minimum) on public.arp_items to service_role;
grant update(state,reviewer,reviewed_at) on public.arp_quotes to service_role;
grant usage,select on sequence public.arp_quotes_id_seq,public.arp_projects_code_seq to service_role;

create table if not exists public.arp_tasks(
 id uuid primary key, project uuid not null references public.arp_projects, title text not null,
 assignee text not null, starts date not null, ends date not null check(ends>=starts),
 author uuid not null, done boolean not null default false, updated_by uuid);
create table if not exists public.arp_invoices(
 id uuid primary key, project uuid not null references public.arp_projects, day date not null,
 direction text not null check(direction in ('Đầu vào','Đầu ra')),party text not null,
 number text not null, net bigint not null check(net>0), vat bigint not null check(vat>=0),
 url text,author uuid not null,unique(party,number,direction));
create table if not exists public.arp_audit(
 id uuid primary key default gen_random_uuid(),created_at timestamptz default now(),
 actor uuid not null,person text not null,operation text not null,reason text not null,
 event_id uuid not null references public.arp_events,before_row jsonb not null,after_row jsonb not null);
alter table public.arp_tasks enable row level security;
alter table public.arp_invoices enable row level security;
alter table public.arp_audit enable row level security;
revoke all on public.arp_tasks,public.arp_invoices,public.arp_audit from public,anon,authenticated;
grant select,insert on public.arp_tasks,public.arp_invoices,public.arp_audit to service_role;
grant update(done,updated_by) on public.arp_tasks to service_role;
grant update(note,amount,cancelled,revision,approved,rate,ot_rate,allowance) on public.arp_events to service_role;
create or replace function public.arp_revise(payload jsonb) returns void language plpgsql set search_path=public,pg_temp as $$
declare r arp_events; updated arp_events; op text:=payload->>'op'; val bigint; allowed numeric;
begin
 select * into strict r from arp_events where id=(payload->>'id')::uuid for update;
 if r.cancelled or r.revision is distinct from (payload->>'revision')::integer or length(trim(payload->>'reason'))=0 then raise exception 'stale'; end if;
 perform 1 from arp_projects where id=r.project for update;
 if op='approve' and r.kind='shift' and not r.approved then
  r.rate:=(payload->>'rate')::bigint;r.ot_rate:=(payload->>'ot_rate')::bigint;r.allowance:=(payload->>'allowance')::bigint;
  if r.rate<=0 or r.ot_rate<0 or (r.overtime>0 and r.ot_rate=0) or r.allowance<0 then raise exception 'rate';end if;
  val:=round(r.qty*r.rate+r.overtime*r.ot_rate)+r.allowance;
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
commit;
