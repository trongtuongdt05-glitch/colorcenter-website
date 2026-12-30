begin;
alter table public.arp_contacts add column if not exists revision integer not null default 0;
alter table public.arp_projects add column if not exists revision integer not null default 0;
alter table public.arp_items add column if not exists revision integer not null default 0;
create table if not exists public.arp_documents(
 id uuid primary key,project uuid not null references public.arp_projects,title text not null,category text not null,
 filename text,link text,actor text not null,author uuid not null,created_at timestamptz not null default now(),
 archived boolean not null default false,revision integer not null default 0,check((link is null)<>(filename is null)));
create index if not exists arp_docs_project on public.arp_documents(project);
create table if not exists public.arp_revisions(
 id uuid primary key default gen_random_uuid(),kind text not null,target uuid not null,actor text not null,author uuid not null,
 reason text not null,created_at timestamptz default now(),prior jsonb not null,current_data jsonb not null);
alter table public.arp_documents enable row level security;
alter table public.arp_revisions enable row level security;
revoke all on public.arp_documents,public.arp_revisions from public,anon,authenticated;
grant select,insert on public.arp_documents,public.arp_revisions to service_role;
grant update(archived,revision) on public.arp_documents to service_role;
grant update(name,phone,address,revision) on public.arp_contacts to service_role;
grant update(title,address,due,revision) on public.arp_projects to service_role;
grant update(name,minimum,revision) on public.arp_items to service_role;
create or replace function public.arp_edit_v7(payload jsonb) returns void language plpgsql set search_path=public,pg_temp as $$
declare target_id uuid:=(payload->>'id')::uuid; entity text:=payload->>'kind'; old_data jsonb; new_data jsonb; table_name text;
begin
 table_name:=case entity when 'customer' then 'arp_contacts' when 'supplier' then 'arp_contacts' when 'project' then 'arp_projects' when 'item' then 'arp_items' when 'document' then 'arp_documents' else null end;
 if table_name is null or coalesce(trim(payload->>'reason'),'')='' then raise exception 'invalid';end if;
 execute format('select to_jsonb(t) from public.%I t where id=$1 for update',table_name) into strict old_data using target_id;
 if (old_data->>'revision')::int is distinct from (payload->>'revision')::int then raise exception 'stale';end if;
 if entity in ('customer','supplier') then
  if old_data->>'kind'<>entity then raise exception 'type';end if;
  update arp_contacts set name=payload->>'name',phone=payload->>'phone',address=payload->>'address',revision=revision+1 where id=target_id;
 elsif entity='project' then
  update arp_projects set title=payload->>'name',address=payload->>'address',due=(payload->>'due')::date,revision=revision+1 where id=target_id;
 elsif entity='item' then
  update arp_items set name=payload->>'name',minimum=(payload->>'minimum')::numeric,revision=revision+1 where id=target_id;
 else
  update arp_documents set archived=not archived,revision=revision+1 where id=target_id;
 end if;
 execute format('select to_jsonb(t) from public.%I t where id=$1',table_name) into strict new_data using target_id;
 insert into arp_revisions(kind,target,actor,author,reason,prior,current_data) values(entity,target_id,payload->>'actor',(payload->>'author')::uuid,payload->>'reason',old_data,new_data);
end $$;
revoke all on function public.arp_edit_v7(jsonb) from public,anon,authenticated;
grant execute on function public.arp_edit_v7(jsonb) to service_role;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('colorc-arp-private','colorc-arp-private',false,4000000,array['image/jpeg','image/png','application/pdf'])
on conflict(id) do nothing;
do $$ begin if exists(select 1 from storage.buckets where id='colorc-arp-private' and public) then raise exception 'Bucket must be private';end if;end $$;
commit;
