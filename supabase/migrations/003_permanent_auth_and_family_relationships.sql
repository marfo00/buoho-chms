-- ============================================================================
-- Buoho District CHMS — Migration 003: Permanent Auth Hardening & Family Relationships
-- Safe & non-destructive: uses CREATE TABLE IF NOT EXISTS / ADD COLUMN IF NOT EXISTS.
-- Does NOT drop, truncate, reset, or overwrite any existing accounts, members, or households.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- PART 1: Permanent Server-Verified Auth Storage (public.system_users)
-- ----------------------------------------------------------------------------
create table if not exists public.system_users (
  id text primary key,
  username text not null,
  name text not null,
  email text,
  phone text,
  role text not null,
  portal_type text not null,
  jurisdiction_level text not null,
  district_id text default 'dist-buoho',
  district_name text default 'Buoho District',
  assembly_id text,
  assembly_name text,
  status text not null default 'active',
  password_hash text,
  password_reset_required boolean default false,
  last_login text default 'Never',
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  linked_officer_id text,
  extra_permissions jsonb default '[]'::jsonb,
  auth_user_id uuid unique
);

-- Ensure all columns exist if system_users was created by an earlier schema version
alter table if exists public.system_users
  add column if not exists password_hash text,
  add column if not exists password_reset_required boolean default false,
  add column if not exists linked_officer_id text,
  add column if not exists extra_permissions jsonb default '[]'::jsonb,
  add column if not exists auth_user_id uuid,
  add column if not exists updated_at timestamptz default now();

-- Guarantee role constraint allows all 5 CHMS roles
do $$
begin
  if exists (
    select 1 from information_schema.table_constraints
    where table_schema = 'public' and table_name = 'system_users' and constraint_name = 'system_users_role_check'
  ) then
    alter table public.system_users drop constraint system_users_role_check;
  end if;
  alter table public.system_users add constraint system_users_role_check
    check (role in ('superadmin', 'district_pastor', 'district_clerk', 'local_presiding_elder', 'local_secretary'));
end $$;

-- Case-insensitive unique username index so duplicate logins can never be registered
create unique index if not exists idx_system_users_username_lower
  on public.system_users (lower(username));

-- Atomic one-time Superadmin bootstrap lock (prevents race-condition double bootstrap)
create table if not exists public.auth_bootstrap_lock (
  id text primary key check (id = 'initial_superadmin'),
  admin_user_id text not null,
  claimed_at timestamptz not null default now()
);

-- Keep system_users and auth_bootstrap_lock completely private from browser anon clients.
-- Only the server-side API (SUPABASE_SERVICE_ROLE_KEY) reads/writes these tables.
alter table public.system_users enable row level security;
alter table public.auth_bootstrap_lock enable row level security;

drop policy if exists "Public read for system_users" on public.system_users;
drop policy if exists "Allow anon read system_users" on public.system_users;
-- No anon/authenticated policies granted intentionally: server service_role bypasses RLS.

-- ----------------------------------------------------------------------------
-- PART 2: Relational Family Relationships (public.member_relationships)
-- ----------------------------------------------------------------------------
create table if not exists public.member_relationships (
  id text primary key,
  district_id text not null default 'dist-buoho',
  local_assembly_id text not null,
  person_id text not null,
  related_member_id text not null,
  relationship_type text not null check (
    relationship_type in (
      'Husband',
      'Wife',
      'Spouse',
      'Father',
      'Mother',
      'Adoptive Parent',
      'Guardian',
      'Grandfather',
      'Grandmother',
      'Son',
      'Daughter',
      'Adopted Son',
      'Adopted Daughter',
      'Step-Son',
      'Step-Daughter',
      'Grandson',
      'Granddaughter',
      'Grandchild',
      'Brother',
      'Sister',
      'Ward',
      'Dependent',
      'Relative',
      'Other'
    )
  ),
  is_primary boolean not null default false,
  start_date date,
  end_date date,
  notes text,
  created_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint member_relationships_no_self check (person_id <> related_member_id),
  constraint member_relationships_unique unique (person_id, related_member_id, relationship_type)
);

-- Add FK references to public.members only when compatible (safe on existing databases)
do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'members') then
    if not exists (
      select 1 from information_schema.table_constraints
      where table_schema = 'public' and table_name = 'member_relationships' and constraint_name = 'fk_member_rel_person'
    ) then
      alter table public.member_relationships
        add constraint fk_member_rel_person
        foreign key (person_id) references public.members(id) on delete cascade;
    end if;
    if not exists (
      select 1 from information_schema.table_constraints
      where table_schema = 'public' and table_name = 'member_relationships' and constraint_name = 'fk_member_rel_related'
    ) then
      alter table public.member_relationships
        add constraint fk_member_rel_related
        foreign key (related_member_id) references public.members(id) on delete cascade;
    end if;
  end if;
end $$;

create index if not exists idx_member_rel_person on public.member_relationships (person_id);
create index if not exists idx_member_rel_related on public.member_relationships (related_member_id);
create index if not exists idx_member_rel_assembly on public.member_relationships (local_assembly_id);
create index if not exists idx_member_rel_district on public.member_relationships (district_id);

-- Enforce jurisdiction & role-based RLS on member_relationships
alter table public.member_relationships enable row level security;

drop policy if exists "member_relationships_select_scoped" on public.member_relationships;
create policy "member_relationships_select_scoped" on public.member_relationships
  for select using (
    public.chms_current_role() = 'superadmin'
    or (district_id = public.chms_current_district() and public.chms_is_district_staff())
    or (local_assembly_id = public.chms_current_assembly())
  );

drop policy if exists "member_relationships_insert_scoped" on public.member_relationships;
create policy "member_relationships_insert_scoped" on public.member_relationships
  for insert with check (
    public.chms_current_role() = 'superadmin'
    or (district_id = public.chms_current_district() and public.chms_is_district_staff())
    or (local_assembly_id = public.chms_current_assembly())
  );

drop policy if exists "member_relationships_update_scoped" on public.member_relationships;
create policy "member_relationships_update_scoped" on public.member_relationships
  for update using (
    public.chms_current_role() = 'superadmin'
    or (district_id = public.chms_current_district() and public.chms_is_district_staff())
    or (local_assembly_id = public.chms_current_assembly())
  );

drop policy if exists "member_relationships_delete_scoped" on public.member_relationships;
create policy "member_relationships_delete_scoped" on public.member_relationships
  for delete using (
    public.chms_current_role() = 'superadmin'
    or (district_id = public.chms_current_district() and public.chms_is_district_staff())
    or (local_assembly_id = public.chms_current_assembly())
  );
