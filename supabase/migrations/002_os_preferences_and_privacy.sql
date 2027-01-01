-- San Buenaventura OS · Migration 002
-- Individual User Preferences Sync + Minor Student PII Protection behind RLS

create table if not exists public.os_user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  preferences jsonb not null default '{}'::jsonb,
  schema_version integer not null default 1,
  updated_at timestamptz not null default now()
);

create index if not exists idx_os_user_preferences_email on public.os_user_preferences (lower(email));

alter table public.os_user_preferences enable row level security;

drop policy if exists "os_prefs_select_own" on public.os_user_preferences;
create policy "os_prefs_select_own"
  on public.os_user_preferences for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "os_prefs_insert_own" on public.os_user_preferences;
create policy "os_prefs_insert_own"
  on public.os_user_preferences for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and lower(email) = lower(coalesce((select auth.jwt() ->> 'email'), ''))
    and lower(email) like '%@sanbuenaventura.org'
  );

drop policy if exists "os_prefs_update_own" on public.os_user_preferences;
create policy "os_prefs_update_own"
  on public.os_user_preferences for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and lower(email) = lower(coalesce((select auth.jwt() ->> 'email'), ''))
  );

drop policy if exists "os_prefs_delete_own" on public.os_user_preferences;
create policy "os_prefs_delete_own"
  on public.os_user_preferences for delete
  to authenticated
  using ((select auth.uid()) = user_id);

create table if not exists public.os_support_schedules (
  specialist_id text primary key,
  timetable jsonb not null default '{}'::jsonb,
  students jsonb not null default '[]'::jsonb,
  observations jsonb not null default '[]'::jsonb,
  matrix_slots jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.os_support_schedules enable row level security;

drop policy if exists "os_support_schedules_select_school" on public.os_support_schedules;
create policy "os_support_schedules_select_school"
  on public.os_support_schedules for select
  to authenticated
  using (lower(coalesce((select auth.jwt() ->> 'email'), '')) like '%@sanbuenaventura.org');
