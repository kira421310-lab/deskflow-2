-- ==============================================================================
-- Deskflow MVP — Clean Database Schema & Strict Multi-Tenant RLS Policies
-- Run in Supabase SQL Editor or via `supabase db push`
-- ==============================================================================

create extension if not exists "pgcrypto";

-- ------------------------------------------------------------------------------
-- 1. Custom Enums
-- ------------------------------------------------------------------------------
do $$ begin
  create type public.plan_tier as enum ('free', 'solo', 'agency');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.project_status as enum ('on_track', 'action_needed', 'completed');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.deliverable_status as enum ('pending_review', 'approved', 'revision_requested');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.invoice_status as enum ('draft', 'sent', 'paid', 'overdue');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.reminder_stage as enum ('pre_due_3d', 'due_today', 'overdue_3d', 'overdue_7d');
exception when duplicate_object then null; end $$;

-- ------------------------------------------------------------------------------
-- 2. Tables
-- ------------------------------------------------------------------------------

create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  logo_url text,
  brand_color text not null default '#18181b' check (brand_color ~ '^#[0-9A-Fa-f]{6}$'),
  custom_subdomain text unique check (custom_subdomain is null or custom_subdomain ~ '^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$'),
  paddle_customer_id text unique,
  paddle_subscription_id text unique,
  plan_tier public.plan_tier not null default 'free',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_workspaces_owner_id on public.workspaces(owner_id);
create index if not exists idx_workspaces_subdomain on public.workspaces(custom_subdomain);
create index if not exists idx_workspaces_paddle_customer on public.workspaces(paddle_customer_id);
create index if not exists idx_workspaces_paddle_sub on public.workspaces(paddle_subscription_id);

create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  name text not null,
  email text not null,
  company_name text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, email)
);

create index if not exists idx_clients_workspace_id on public.clients(workspace_id);
create index if not exists idx_clients_user_id on public.clients(user_id);
create index if not exists idx_clients_email_lower on public.clients(lower(email));

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  client_id uuid not null references public.clients(id) on delete cascade,
  title text not null,
  status public.project_status not null default 'on_track',
  progress_pct integer not null default 0 check (progress_pct >= 0 and progress_pct <= 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_projects_workspace_id on public.projects(workspace_id);
create index if not exists idx_projects_client_id on public.projects(client_id);

create table if not exists public.milestones (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null,
  is_completed boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_milestones_project_id on public.milestones(project_id);

create table if not exists public.deliverables (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null,
  file_url text not null,
  file_name text,
  file_size bigint,
  mime_type text,
  version integer not null default 1 check (version >= 1),
  status public.deliverable_status not null default 'pending_review',
  feedback_note text,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_deliverables_project_id on public.deliverables(project_id);
create index if not exists idx_deliverables_status on public.deliverables(status);

create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  client_id uuid not null references public.clients(id) on delete cascade,
  invoice_number text not null,
  description text not null default 'Project milestone invoice',
  amount_cents integer not null check (amount_cents > 0),
  currency text not null default 'usd' check (char_length(currency) = 3),
  due_date date not null,
  status public.invoice_status not null default 'draft',
  payment_url text,
  paddle_transaction_id text unique,
  auto_chase_enabled boolean not null default true,
  last_reminder_sent_at timestamptz,
  last_reminder_stage public.reminder_stage,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_invoices_project_id on public.invoices(project_id);
create index if not exists idx_invoices_client_id on public.invoices(client_id);
create index if not exists idx_invoices_status_due on public.invoices(status, due_date);
create index if not exists idx_invoices_auto_chase on public.invoices(auto_chase_enabled, status, due_date);
create index if not exists idx_invoices_paddle_tx on public.invoices(paddle_transaction_id);

create table if not exists public.invoice_reminder_logs (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices(id) on delete cascade,
  stage public.reminder_stage not null,
  sent_to text not null,
  resend_email_id text,
  sent_at timestamptz not null default now(),
  unique (invoice_id, stage)
);

create index if not exists idx_reminder_logs_invoice_id on public.invoice_reminder_logs(invoice_id);

create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  actor_name text not null,
  actor_role text not null default 'system' check (actor_role in ('agency', 'client', 'system')),
  message text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_activity_logs_project_created on public.activity_logs(project_id, created_at desc);

-- ------------------------------------------------------------------------------
-- 3. Utility Triggers
-- ------------------------------------------------------------------------------

create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_workspaces_updated_at on public.workspaces;
create trigger trg_workspaces_updated_at before update on public.workspaces
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_clients_updated_at on public.clients;
create trigger trg_clients_updated_at before update on public.clients
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_projects_updated_at on public.projects;
create trigger trg_projects_updated_at before update on public.projects
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_milestones_updated_at on public.milestones;
create trigger trg_milestones_updated_at before update on public.milestones
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_deliverables_updated_at on public.deliverables;
create trigger trg_deliverables_updated_at before update on public.deliverables
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_invoices_updated_at on public.invoices;
create trigger trg_invoices_updated_at before update on public.invoices
  for each row execute function public.handle_updated_at();

create or replace function public.recalculate_project_progress()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target_project_id uuid;
  total_count integer;
  done_count integer;
  pct integer;
begin
  target_project_id := coalesce(new.project_id, old.project_id);

  select count(*), count(*) filter (where is_completed = true)
    into total_count, done_count
    from public.milestones
   where project_id = target_project_id;

  if total_count = 0 then
    pct := 0;
  else
    pct := round((done_count::numeric / total_count::numeric) * 100)::integer;
  end if;

  update public.projects
     set progress_pct = pct,
         status = case
           when total_count > 0 and done_count = total_count then 'completed'::public.project_status
           when status = 'completed'::public.project_status and done_count < total_count then 'on_track'::public.project_status
           else status
         end
   where id = target_project_id;

  return coalesce(new, old);
end;
$$;

drop trigger if exists trg_milestones_recalc_progress on public.milestones;
create trigger trg_milestones_recalc_progress
  after insert or update or delete on public.milestones
  for each row execute function public.recalculate_project_progress();

create or replace function public.link_client_user_on_signup()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.email is not null then
    update public.clients
       set user_id = new.id
     where lower(email) = lower(new.email)
       and user_id is null;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_auth_user_link_client on auth.users;
create trigger trg_auth_user_link_client
  after insert on auth.users
  for each row execute function public.link_client_user_on_signup();

create or replace function public.guard_client_deliverable_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  is_owner boolean;
begin
  select exists (
    select 1
      from public.projects p
      join public.workspaces w on w.id = p.workspace_id
     where p.id = old.project_id
       and w.owner_id = auth.uid()
  ) into is_owner;

  if not is_owner and auth.role() = 'authenticated' then
    if new.project_id is distinct from old.project_id
       or new.title is distinct from old.title
       or new.file_url is distinct from old.file_url
       or new.version is distinct from old.version
       or new.file_name is distinct from old.file_name
       or new.file_size is distinct from old.file_size
       or new.mime_type is distinct from old.mime_type then
      raise exception 'Clients may only update deliverable status and feedback_note.';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_guard_client_deliverable_update on public.deliverables;
create trigger trg_guard_client_deliverable_update
  before update on public.deliverables
  for each row execute function public.guard_client_deliverable_update();

-- ------------------------------------------------------------------------------
-- 4. RLS Helper Functions
-- ------------------------------------------------------------------------------

create or replace function public.is_workspace_owner(ws_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.workspaces
     where id = ws_id
       and owner_id = auth.uid()
  );
$$;

create or replace function public.is_client_self(c_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.clients
     where id = c_id
       and (
         user_id = auth.uid()
         or (user_id is null and lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')))
       )
  );
$$;

create or replace function public.is_workspace_client(ws_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.clients
     where workspace_id = ws_id
       and (
         user_id = auth.uid()
         or (user_id is null and lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')))
       )
  );
$$;

create or replace function public.is_project_owner(p_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
      from public.projects p
      join public.workspaces w on w.id = p.workspace_id
     where p.id = p_id
       and w.owner_id = auth.uid()
  );
$$;

create or replace function public.is_project_client(p_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
      from public.projects p
      join public.clients c on c.id = p.client_id
     where p.id = p_id
       and (
         c.user_id = auth.uid()
         or (c.user_id is null and lower(c.email) = lower(coalesce(auth.jwt() ->> 'email', '')))
       )
  );
$$;

-- ------------------------------------------------------------------------------
-- 5. Table Grants & Row Level Security (STRICT MULTI-TENANT ISOLATION)
-- ------------------------------------------------------------------------------

grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to authenticated, service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;

alter table public.workspaces enable row level security;
alter table public.clients enable row level security;
alter table public.projects enable row level security;
alter table public.milestones enable row level security;
alter table public.deliverables enable row level security;
alter table public.invoices enable row level security;
alter table public.invoice_reminder_logs enable row level security;
alter table public.activity_logs enable row level security;

drop policy if exists "workspaces_owner_all" on public.workspaces;
create policy "workspaces_owner_all" on public.workspaces
  for all using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

drop policy if exists "workspaces_client_read_brand" on public.workspaces;
create policy "workspaces_client_read_brand" on public.workspaces
  for select using (public.is_workspace_client(id));

drop policy if exists "clients_owner_all" on public.clients;
create policy "clients_owner_all" on public.clients
  for all using (public.is_workspace_owner(workspace_id))
  with check (public.is_workspace_owner(workspace_id));

drop policy if exists "clients_self_select" on public.clients;
create policy "clients_self_select" on public.clients
  for select using (public.is_client_self(id));

drop policy if exists "projects_owner_all" on public.projects;
create policy "projects_owner_all" on public.projects
  for all using (public.is_workspace_owner(workspace_id))
  with check (public.is_workspace_owner(workspace_id));

drop policy if exists "projects_client_select" on public.projects;
create policy "projects_client_select" on public.projects
  for select using (public.is_client_self(client_id));

drop policy if exists "milestones_owner_all" on public.milestones;
create policy "milestones_owner_all" on public.milestones
  for all using (public.is_project_owner(project_id))
  with check (public.is_project_owner(project_id));

drop policy if exists "milestones_client_select" on public.milestones;
create policy "milestones_client_select" on public.milestones
  for select using (public.is_project_client(project_id));

drop policy if exists "deliverables_owner_all" on public.deliverables;
create policy "deliverables_owner_all" on public.deliverables
  for all using (public.is_project_owner(project_id))
  with check (public.is_project_owner(project_id));

drop policy if exists "deliverables_client_select" on public.deliverables;
create policy "deliverables_client_select" on public.deliverables
  for select using (public.is_project_client(project_id));

drop policy if exists "deliverables_client_review_update" on public.deliverables;
create policy "deliverables_client_review_update" on public.deliverables
  for update
  using (public.is_project_client(project_id))
  with check (
    public.is_project_client(project_id)
    and status in ('approved', 'revision_requested')
  );

drop policy if exists "invoices_owner_all" on public.invoices;
create policy "invoices_owner_all" on public.invoices
  for all using (public.is_project_owner(project_id))
  with check (public.is_project_owner(project_id));

drop policy if exists "invoices_client_select" on public.invoices;
create policy "invoices_client_select" on public.invoices
  for select using (
    public.is_client_self(client_id)
    and status <> 'draft'
  );

drop policy if exists "reminder_logs_owner_select" on public.invoice_reminder_logs;
create policy "reminder_logs_owner_select" on public.invoice_reminder_logs
  for select using (
    exists (
      select 1 from public.invoices i
       where i.id = invoice_id
         and public.is_project_owner(i.project_id)
    )
  );

drop policy if exists "activity_logs_owner_all" on public.activity_logs;
create policy "activity_logs_owner_all" on public.activity_logs
  for all using (public.is_project_owner(project_id))
  with check (public.is_project_owner(project_id));

drop policy if exists "activity_logs_client_select" on public.activity_logs;
create policy "activity_logs_client_select" on public.activity_logs
  for select using (public.is_project_client(project_id));

drop policy if exists "activity_logs_client_insert" on public.activity_logs;
create policy "activity_logs_client_insert" on public.activity_logs
  for insert with check (
    public.is_project_client(project_id)
    and actor_role = 'client'
  );

-- ------------------------------------------------------------------------------
-- 6. Supabase Storage Buckets & Policies
-- ------------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit)
values ('deliverables', 'deliverables', false, 52428800)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public, file_size_limit)
values ('workspace-logos', 'workspace-logos', true, 5242880)
on conflict (id) do nothing;

drop policy if exists "deliverables_bucket_owner_all" on storage.objects;
create policy "deliverables_bucket_owner_all" on storage.objects
  for all using (
    bucket_id = 'deliverables'
    and public.is_workspace_owner((storage.foldername(name))[1]::uuid)
  )
  with check (
    bucket_id = 'deliverables'
    and public.is_workspace_owner((storage.foldername(name))[1]::uuid)
  );

drop policy if exists "deliverables_bucket_client_read" on storage.objects;
create policy "deliverables_bucket_client_read" on storage.objects
  for select using (
    bucket_id = 'deliverables'
    and public.is_project_client((storage.foldername(name))[2]::uuid)
  );

drop policy if exists "logos_bucket_public_read" on storage.objects;
create policy "logos_bucket_public_read" on storage.objects
  for select using (bucket_id = 'workspace-logos');

drop policy if exists "logos_bucket_owner_write" on storage.objects;
create policy "logos_bucket_owner_write" on storage.objects
  for insert with check (
    bucket_id = 'workspace-logos'
    and public.is_workspace_owner((storage.foldername(name))[1]::uuid)
  );

drop policy if exists "logos_bucket_owner_update" on storage.objects;
create policy "logos_bucket_owner_update" on storage.objects
  for update using (
    bucket_id = 'workspace-logos'
    and public.is_workspace_owner((storage.foldername(name))[1]::uuid)
  );

drop policy if exists "logos_bucket_owner_delete" on storage.objects;
create policy "logos_bucket_owner_delete" on storage.objects
  for delete using (
    bucket_id = 'workspace-logos'
    and public.is_workspace_owner((storage.foldername(name))[1]::uuid)
  );
