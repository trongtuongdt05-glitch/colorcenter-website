create table if not exists public.blog_posts (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  description text not null,
  keyword text not null,
  body text not null,
  published boolean not null default false,
  updated_at timestamptz not null default now()
);
create index if not exists blog_posts_public_idx on public.blog_posts (updated_at desc) where published;
alter table public.blog_posts enable row level security;
revoke all on public.blog_posts from anon, authenticated;
grant select, insert, update, delete on public.blog_posts to service_role;

alter table public.blog_posts add column if not exists images jsonb not null default '[]'::jsonb;
