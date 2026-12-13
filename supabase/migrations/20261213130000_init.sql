-- Fase 3 · esquema inicial de Fuencode Content Empire
-- Todo registro pertenece a un usuario (owner_id) y, cuando aplica, a una cuenta (account_id).
-- RLS: cada usuario solo ve y modifica lo suyo; las filas hijas solo pueden apuntar a cuentas propias.

create extension if not exists pgcrypto;

-- Utilidades ----------------------------------------------------------------
create or replace function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;

-- Cuentas -------------------------------------------------------------------
create table public.accounts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 80),
  handle text not null default '' check (char_length(handle) <= 60),
  platform text not null check (platform in ('instagram', 'tiktok', 'youtube')),
  niche text not null default '',
  language text not null default 'es',
  audience text not null default '',
  strategy text not null default '',
  visual_identity jsonb not null default '{}'::jsonb,
  goals jsonb not null default '[]'::jsonb,
  status text not null default 'draft' check (status in ('draft', 'active', 'paused')),
  connected boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index accounts_owner_idx on public.accounts(owner_id);
create trigger accounts_updated before update on public.accounts for each row execute function public.set_updated_at();

-- ¿La cuenta pertenece al usuario actual? (para comprobar filas hijas)
create or replace function public.owns_account(acc uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.accounts a where a.id = acc and a.owner_id = (select auth.uid()));
$$;
revoke all on function public.owns_account(uuid) from public, anon;
grant execute on function public.owns_account(uuid) to authenticated;

-- Agentes -------------------------------------------------------------------
create table public.agents (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  account_id uuid references public.accounts(id) on delete cascade,
  role text not null check (role in ('researcher', 'creative', 'producer', 'analyst', 'account')),
  name text not null,
  model text not null,
  memory jsonb not null default '{}'::jsonb,
  budget_daily_usd numeric(10,4) not null default 1 check (budget_daily_usd >= 0),
  budget_monthly_usd numeric(10,4) not null default 20 check (budget_monthly_usd >= 0),
  active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index agents_account_idx on public.agents(account_id);
create index agents_owner_idx on public.agents(owner_id);
create trigger agents_updated before update on public.agents for each row execute function public.set_updated_at();

create table public.agent_tasks (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  account_id uuid references public.accounts(id) on delete cascade,
  agent_id uuid references public.agents(id) on delete set null,
  role text not null check (role in ('researcher', 'creative', 'producer', 'analyst', 'account')),
  title text not null,
  input jsonb not null default '{}'::jsonb,
  result jsonb,
  status text not null default 'queued' check (status in ('queued', 'running', 'needs_human', 'done', 'failed')),
  error text,
  model text,
  input_tokens integer not null default 0,
  output_tokens integer not null default 0,
  cost_usd numeric(10,6) not null default 0,
  started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz not null default now()
);
create index agent_tasks_account_idx on public.agent_tasks(account_id);
create index agent_tasks_agent_idx on public.agent_tasks(agent_id);
create index agent_tasks_owner_status_idx on public.agent_tasks(owner_id, status);

create table public.agent_messages (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  account_id uuid not null references public.accounts(id) on delete cascade,
  agent_id uuid references public.agents(id) on delete set null,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  input_tokens integer not null default 0,
  output_tokens integer not null default 0,
  cost_usd numeric(10,6) not null default 0,
  created_at timestamptz not null default now()
);
create index agent_messages_account_idx on public.agent_messages(account_id, created_at);
create index agent_messages_agent_idx on public.agent_messages(agent_id);
create index agent_messages_owner_idx on public.agent_messages(owner_id);

-- Contenido, aprobación y publicación --------------------------------------
create table public.content_items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  account_id uuid not null references public.accounts(id) on delete cascade,
  title text not null,
  stage smallint not null default 1 check (stage between 1 and 12),
  status text not null default 'in_progress' check (status in ('in_progress', 'in_review', 'approved', 'rejected', 'archived')),
  idea text,
  script text,
  visual_prompts jsonb not null default '[]'::jsonb,
  assets jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index content_items_account_idx on public.content_items(account_id);
create index content_items_owner_idx on public.content_items(owner_id);
create trigger content_items_updated before update on public.content_items for each row execute function public.set_updated_at();

create table public.approvals (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  content_item_id uuid not null references public.content_items(id) on delete cascade,
  decision text not null check (decision in ('approved', 'rejected')),
  note text,
  decided_at timestamptz not null default now()
);
create index approvals_item_idx on public.approvals(content_item_id);
create index approvals_owner_idx on public.approvals(owner_id);

create table public.publications (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  account_id uuid not null references public.accounts(id) on delete cascade,
  content_item_id uuid references public.content_items(id) on delete set null,
  approval_id uuid references public.approvals(id) on delete restrict,
  platform text not null check (platform in ('instagram', 'tiktok', 'youtube')),
  title text not null,
  status text not null default 'draft' check (status in ('draft', 'pending_approval', 'approved', 'scheduled', 'published', 'failed')),
  scheduled_at timestamptz,
  published_at timestamptz,
  external_id text,
  external_url text,
  error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Sin aprobación humana no se puede programar ni publicar.
  constraint publications_need_approval check (status not in ('approved', 'scheduled', 'published') or approval_id is not null),
  -- "Publicado" solo con confirmación de la plataforma.
  constraint publications_published_confirmed check (status <> 'published' or (external_id is not null and published_at is not null))
);
create index publications_account_idx on public.publications(account_id);
create index publications_item_idx on public.publications(content_item_id);
create index publications_approval_idx on public.publications(approval_id);
create index publications_owner_sched_idx on public.publications(owner_id, scheduled_at);
create trigger publications_updated before update on public.publications for each row execute function public.set_updated_at();

-- Métricas y dinero ---------------------------------------------------------
create table public.metrics (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  account_id uuid not null references public.accounts(id) on delete cascade,
  publication_id uuid references public.publications(id) on delete cascade,
  captured_on date not null,
  source text not null,
  followers integer,
  views bigint,
  likes integer,
  comments integer,
  shares integer,
  saves integer,
  watch_time_s bigint,
  retention jsonb,
  created_at timestamptz not null default now()
);
create index metrics_account_day_idx on public.metrics(account_id, captured_on);
create index metrics_publication_idx on public.metrics(publication_id);
create index metrics_owner_idx on public.metrics(owner_id);

create table public.costs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  account_id uuid references public.accounts(id) on delete set null,
  agent_task_id uuid references public.agent_tasks(id) on delete set null,
  category text not null check (category in ('ai', 'voice', 'video', 'infrastructure', 'tool', 'other')),
  description text not null,
  amount_usd numeric(12,6) not null check (amount_usd >= 0),
  occurred_on date not null default current_date,
  created_at timestamptz not null default now()
);
create index costs_account_idx on public.costs(account_id, occurred_on);
create index costs_task_idx on public.costs(agent_task_id);
create index costs_owner_idx on public.costs(owner_id);

create table public.revenues (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  account_id uuid not null references public.accounts(id) on delete cascade,
  source text not null,
  amount_usd numeric(12,2) not null check (amount_usd >= 0),
  occurred_on date not null default current_date,
  created_at timestamptz not null default now()
);
create index revenues_account_idx on public.revenues(account_id, occurred_on);
create index revenues_owner_idx on public.revenues(owner_id);

-- Registro de acciones (solo inserción y lectura) --------------------------
create table public.audit_log (
  id bigint generated always as identity primary key,
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  account_id uuid references public.accounts(id) on delete set null,
  actor text not null,
  action text not null,
  entity text not null,
  entity_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index audit_log_owner_idx on public.audit_log(owner_id, created_at desc);
create index audit_log_account_idx on public.audit_log(account_id);

-- RLS ------------------------------------------------------------------------
alter table public.accounts enable row level security;
create policy accounts_own on public.accounts for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

do $$
declare t text;
begin
  -- Tablas hijas con account_id opcional
  foreach t in array array['agents', 'agent_tasks', 'costs'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format($p$create policy %I on public.%I for all to authenticated
      using (owner_id = (select auth.uid()))
      with check (owner_id = (select auth.uid()) and (account_id is null or public.owns_account(account_id)))$p$, t || '_own', t);
  end loop;
  -- Tablas hijas con account_id obligatorio
  foreach t in array array['agent_messages', 'content_items', 'publications', 'metrics', 'revenues'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format($p$create policy %I on public.%I for all to authenticated
      using (owner_id = (select auth.uid()))
      with check (owner_id = (select auth.uid()) and public.owns_account(account_id))$p$, t || '_own', t);
  end loop;
end $$;

alter table public.approvals enable row level security;
create policy approvals_own on public.approvals for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()) and exists (
    select 1 from public.content_items c where c.id = content_item_id and c.owner_id = (select auth.uid())));

alter table public.audit_log enable row level security;
create policy audit_log_read on public.audit_log for select to authenticated using (owner_id = (select auth.uid()));
create policy audit_log_insert on public.audit_log for insert to authenticated
  with check (owner_id = (select auth.uid()) and (account_id is null or public.owns_account(account_id)));
