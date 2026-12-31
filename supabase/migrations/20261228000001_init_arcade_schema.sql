-- THE ARCADE (AI Portfolio Builder) initial schema & RLS policies

create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table if not exists public.workspace_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  primary_email text not null default '',
  auto_diagnostics boolean not null default true,
  semantic_landmarks boolean not null default true,
  default_template text not null default 'minimalist'
    check (default_template in ('minimalist', 'developer', 'creative')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists set_workspace_settings_updated_at on public.workspace_settings;
create trigger set_workspace_settings_updated_at
  before update on public.workspace_settings
  for each row
  execute function public.set_updated_at();

create table if not exists public.portfolios (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  client_build_id text,
  title text not null,
  score integer not null default 0 check (score >= 0 and score <= 100),
  portfolio jsonb not null,
  theme jsonb not null,
  resume_filename text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists portfolios_user_id_updated_at_idx
  on public.portfolios (user_id, updated_at desc);

create unique index if not exists portfolios_user_client_build_unique_idx
  on public.portfolios (user_id, client_build_id)
  where client_build_id is not null;

drop trigger if exists set_portfolios_updated_at on public.portfolios;
create trigger set_portfolios_updated_at
  before update on public.portfolios
  for each row
  execute function public.set_updated_at();

create table if not exists public.portfolio_drafts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  portfolio jsonb not null,
  theme jsonb not null,
  updated_at timestamptz not null default now()
);

drop trigger if exists set_portfolio_drafts_updated_at on public.portfolio_drafts;
create trigger set_portfolio_drafts_updated_at
  before update on public.portfolio_drafts
  for each row
  execute function public.set_updated_at();

-- Row Level Security & explicit table grants
alter table public.workspace_settings enable row level security;
alter table public.portfolios enable row level security;
alter table public.portfolio_drafts enable row level security;

revoke all on public.workspace_settings from anon, public;
revoke all on public.portfolios from anon, public;
revoke all on public.portfolio_drafts from anon, public;

grant select, insert, update, delete on public.workspace_settings to authenticated;
grant select, insert, update, delete on public.portfolios to authenticated;
grant select, insert, update, delete on public.portfolio_drafts to authenticated;

-- workspace_settings policies
create policy "workspace_settings_select_own"
  on public.workspace_settings for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "workspace_settings_insert_own"
  on public.workspace_settings for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "workspace_settings_update_own"
  on public.workspace_settings for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "workspace_settings_delete_own"
  on public.workspace_settings for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- portfolios policies
create policy "portfolios_select_own"
  on public.portfolios for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "portfolios_insert_own"
  on public.portfolios for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "portfolios_update_own"
  on public.portfolios for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "portfolios_delete_own"
  on public.portfolios for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- portfolio_drafts policies
create policy "portfolio_drafts_select_own"
  on public.portfolio_drafts for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "portfolio_drafts_insert_own"
  on public.portfolio_drafts for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "portfolio_drafts_update_own"
  on public.portfolio_drafts for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "portfolio_drafts_delete_own"
  on public.portfolio_drafts for delete
  to authenticated
  using ((select auth.uid()) = user_id);
