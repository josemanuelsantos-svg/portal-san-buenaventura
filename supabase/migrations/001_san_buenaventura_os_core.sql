-- San Buenaventura OS Core Schema (Infantil y Primaria)
-- Non-destructive: coexists with existing public.actas and public.school_settings

create table if not exists public.os_role_assignments (
  email text primary key,
  role text not null check (role in ('direccion', 'coordinacion_ei', 'coordinacion_ep', 'orientacion', 'secretaria', 'docente')),
  teacher_id text,
  stage text check (stage in ('Infantil', 'Primaria', 'Direccion', 'Orientacion', 'Secretaria')),
  updated_at timestamptz not null default now()
);

create table if not exists public.os_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  teacher_id text,
  full_name text not null,
  stage text check (stage in ('Infantil', 'Primaria', 'Direccion', 'Orientacion', 'Secretaria')),
  dept text,
  avatar_url text,
  last_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.os_notices (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  category text not null default 'general',
  stage text not null default 'all' check (stage in ('all', 'Infantil', 'Primaria')),
  pinned boolean not null default false,
  author_email text not null,
  author_name text not null,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.os_events (
  id uuid primary key default gen_random_uuid(),
  event_type text not null,
  source_app text not null default 'sanbuenaventura-os',
  actor_email text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.os_sso_tickets (
  ticket_hash text primary key,
  target_app text not null,
  user_email text not null,
  user_name text not null,
  user_role text not null,
  teacher_id text,
  stage text,
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now()
);

-- Indexes
create index if not exists idx_os_profiles_email on public.os_profiles (lower(email));
create index if not exists idx_os_notices_created_at on public.os_notices (created_at desc);
create index if not exists idx_os_notices_stage_pinned on public.os_notices (stage, pinned);
create index if not exists idx_os_events_type_created on public.os_events (event_type, created_at desc);
create index if not exists idx_os_sso_tickets_expires on public.os_sso_tickets (expires_at);

-- Enable RLS on all OS tables
alter table public.os_role_assignments enable row level security;
alter table public.os_profiles enable row level security;
alter table public.os_notices enable row level security;
alter table public.os_events enable row level security;
alter table public.os_sso_tickets enable row level security;

-- Policies for os_role_assignments
drop policy if exists "os_roles_select_school" on public.os_role_assignments;
create policy "os_roles_select_school"
  on public.os_role_assignments for select
  to authenticated
  using (lower(coalesce((select auth.jwt() ->> 'email'), '')) like '%@sanbuenaventura.org');

-- Policies for os_profiles
drop policy if exists "os_profiles_select_school" on public.os_profiles;
create policy "os_profiles_select_school"
  on public.os_profiles for select
  to authenticated
  using (lower(coalesce((select auth.jwt() ->> 'email'), '')) like '%@sanbuenaventura.org');

drop policy if exists "os_profiles_insert_own" on public.os_profiles;
create policy "os_profiles_insert_own"
  on public.os_profiles for insert
  to authenticated
  with check (
    (select auth.uid()) = id
    and lower(email) = lower(coalesce((select auth.jwt() ->> 'email'), ''))
    and lower(email) like '%@sanbuenaventura.org'
  );

drop policy if exists "os_profiles_update_own" on public.os_profiles;
create policy "os_profiles_update_own"
  on public.os_profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check (
    (select auth.uid()) = id
    and lower(email) = lower(coalesce((select auth.jwt() ->> 'email'), ''))
  );

-- Policies for os_notices
drop policy if exists "os_notices_select_school" on public.os_notices;
create policy "os_notices_select_school"
  on public.os_notices for select
  to authenticated
  using (lower(coalesce((select auth.jwt() ->> 'email'), '')) like '%@sanbuenaventura.org');

drop policy if exists "os_notices_insert_school" on public.os_notices;
create policy "os_notices_insert_school"
  on public.os_notices for insert
  to authenticated
  with check (
    lower(coalesce((select auth.jwt() ->> 'email'), '')) like '%@sanbuenaventura.org'
    and lower(author_email) = lower(coalesce((select auth.jwt() ->> 'email'), ''))
  );

drop policy if exists "os_notices_delete_author_or_admin" on public.os_notices;
create policy "os_notices_delete_author_or_admin"
  on public.os_notices for delete
  to authenticated
  using (
    lower(author_email) = lower(coalesce((select auth.jwt() ->> 'email'), ''))
    or exists (
      select 1 from public.os_role_assignments r
      where lower(r.email) = lower(coalesce((select auth.jwt() ->> 'email'), ''))
        and r.role in ('direccion', 'coordinacion_ei', 'coordinacion_ep')
    )
  );

-- Policies for os_events
drop policy if exists "os_events_select_school" on public.os_events;
create policy "os_events_select_school"
  on public.os_events for select
  to authenticated
  using (lower(coalesce((select auth.jwt() ->> 'email'), '')) like '%@sanbuenaventura.org');

drop policy if exists "os_events_insert_own" on public.os_events;
create policy "os_events_insert_own"
  on public.os_events for insert
  to authenticated
  with check (
    lower(coalesce((select auth.jwt() ->> 'email'), '')) like '%@sanbuenaventura.org'
    and lower(actor_email) = lower(coalesce((select auth.jwt() ->> 'email'), ''))
  );

-- Seed authoritative EI/EP leadership & orientation roles
insert into public.os_role_assignments (email, role, teacher_id, stage) values
  ('josemanuelsantos@sanbuenaventura.org', 'direccion', 'jos7', 'Direccion'),
  ('elenadiaz@sanbuenaventura.org', 'coordinacion_ei', 'ediaz', 'Infantil'),
  ('beadeleon@sanbuenaventura.org', 'coordinacion_ep', 'bleo0', 'Primaria'),
  ('belenhernando@sanbuenaventura.org', 'orientacion', 'm851', 'Orientacion'),
  ('orientacionep@sanbuenaventura.org', 'orientacion', null, 'Orientacion')
on conflict (email) do update set
  role = excluded.role,
  teacher_id = excluded.teacher_id,
  stage = excluded.stage,
  updated_at = now();
