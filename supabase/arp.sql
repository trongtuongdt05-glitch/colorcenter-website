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
create unique index if not exists arp_shift on public.arp_events(project,author,day) where kind='shift';
create index if not exists arp_ev_item on public.arp_events(item);
create index if not exists arp_ev_project on public.arp_events(project);
create or replace function public.arp_check_event() returns trigger language plpgsql set search_path=public,pg_temp as $$
declare balance numeric; stock numeric; cost numeric; signed boolean;
begin
 if new.kind<>'stockin' then
  perform 1 from arp_projects where id=new.project for update;
  if not found then raise exception 'project';end if;
 end if;
 if new.kind='order' then
  select total into strict new.amount from arp_quotes where id=new.quote and project_id=new.project and state='Đã duyệt';
 elsif new.kind in ('sign','change','receipt') then
  select sum(case when kind='receipt' then -amount else amount end),bool_or(kind='sign') into balance,signed from arp_events where project=new.project and kind in ('order','change','sign','receipt');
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
commit;
