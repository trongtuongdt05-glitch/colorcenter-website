begin;
create table if not exists public.arp_quotes (
 id bigint generated always as identity primary key,
 order_id uuid references public.crm_orders(id) on delete set null,
 data jsonb not null,
 total bigint not null check(total>=0),
 state text not null default 'Nháp' check(state in ('Nháp','Chờ duyệt','Đã duyệt','Trả lại')),
 author uuid not null, reviewer uuid, reviewed_at timestamptz,
 created_at timestamptz not null default now()
);
alter table public.arp_quotes enable row level security;
revoke all on public.arp_quotes from public, anon, authenticated;
grant select,insert on public.arp_quotes to service_role;
grant update(state, reviewer, reviewed_at) on public.arp_quotes to service_role;
grant usage,select on sequence public.arp_quotes_id_seq to service_role;
commit;
