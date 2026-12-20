-- ============================================================================
-- Buoho District CHMS — Additive Membership Registration & Form Config Migration (002)
-- Safe to run on an existing Supabase PostgreSQL project.
-- Non-destructive: uses CREATE TABLE IF NOT EXISTS and ADD COLUMN IF NOT EXISTS.
-- Does NOT delete, truncate, or overwrite any existing member or household records.
-- ============================================================================

-- 1. Extend existing system_users to support explicit per-user permission grants
--    (e.g., granting 'membership_form.configure' to a specific district_clerk)
alter table if exists public.system_users
  add column if not exists extra_permissions jsonb default '[]'::jsonb;

-- 2. Extend existing public.members table with Church Membership Registration Form fields
alter table if exists public.members
  add column if not exists middle_name text,
  add column if not exists place_of_birth text,
  add column if not exists hometown text,
  add column if not exists member_type text,
  add column if not exists education_other text,
  add column if not exists address_line_1 text,
  add column if not exists street_name text,
  add column if not exists city_town text,
  add column if not exists community text,
  add column if not exists gps_address text,
  add column if not exists gps_lat double precision,
  add column if not exists gps_lng double precision,
  add column if not exists gps_accuracy double precision,
  add column if not exists gps_captured_at timestamptz,
  add column if not exists holy_spirit_baptism_date date,
  add column if not exists water_baptism_place text,
  add column if not exists water_baptism_district_or_church text,
  add column if not exists water_baptism_minister text,
  add column if not exists dedicated boolean,
  add column if not exists dedication_date date,
  add column if not exists dedication_minister text,
  add column if not exists dedication_church text,
  add column if not exists custom_fields jsonb default '{}'::jsonb,
  add column if not exists change_history jsonb default '[]'::jsonb,
  add column if not exists form_config_version integer,
  add column if not exists is_draft boolean default false;

do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'members') then
    if exists (
      select 1 from information_schema.table_constraints
      where table_schema = 'public' and table_name = 'members' and constraint_name = 'members_member_type_check'
    ) then
      alter table public.members drop constraint members_member_type_check;
    end if;
    alter table public.members add constraint members_member_type_check
      check (member_type is null or member_type in ('Member', 'New Convert'));
  end if;
end $$;

create index if not exists idx_members_household on public.members (household_id);
create index if not exists idx_members_assembly_name on public.members (local_assembly_id, full_name);
create index if not exists idx_members_communicant on public.members (communicant);

-- 3. Configurable Membership Registration Form schemas (versioned)
create table if not exists public.membership_form_configs (
  id text primary key,
  organization_title text not null default 'THE CHURCH OF PENTECOST',
  form_title text not null default 'CHURCH MEMBERSHIP REGISTRATION FORM',
  intro_text text not null default 'Fields marked with an asterisk (*) are required. Complete the applicable fields. Dates should be entered in DD/MM/YYYY format.',
  version integer not null default 1,
  status text not null default 'published' check (status in ('draft', 'published')),
  sections jsonb not null default '[]'::jsonb,
  published_at timestamptz,
  published_by text,
  updated_at timestamptz not null default now(),
  updated_by text
);

-- 4. Saved Membership Registration Drafts (for incomplete house-to-house forms)
create table if not exists public.membership_drafts (
  id text primary key,
  member_id text,
  household_id text,
  assembly_id text not null,
  assembly_name text,
  display_name text not null default 'Untitled Registration Draft',
  values jsonb not null default '{}'::jsonb,
  recorded_by_user_id text,
  recorded_by_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_membership_drafts_assembly on public.membership_drafts (assembly_id);
create index if not exists idx_membership_drafts_user on public.membership_drafts (recorded_by_user_id);

-- 5. Row Level Security for new tables
alter table public.membership_form_configs enable row level security;
alter table public.membership_drafts enable row level security;

drop policy if exists "form_configs_select_auth" on public.membership_form_configs;
create policy "form_configs_select_auth" on public.membership_form_configs
  for select using (public.chms_current_role() is not null);

drop policy if exists "form_configs_write_authorized" on public.membership_form_configs;
create policy "form_configs_write_authorized" on public.membership_form_configs
  for all using (
    public.chms_current_role() = 'superadmin'
    or exists (
      select 1 from public.system_users su
      where su.auth_user_id = auth.uid()
        and su.status = 'active'
        and su.extra_permissions @> '["membership_form.configure"]'::jsonb
    )
  );

drop policy if exists "membership_drafts_select_scoped" on public.membership_drafts;
create policy "membership_drafts_select_scoped" on public.membership_drafts
  for select using (
    public.chms_current_role() = 'superadmin'
    or public.chms_is_district_staff()
    or assembly_id = public.chms_current_assembly()
  );

drop policy if exists "membership_drafts_write_scoped" on public.membership_drafts;
create policy "membership_drafts_write_scoped" on public.membership_drafts
  for all using (
    public.chms_current_role() = 'superadmin'
    or public.chms_is_district_staff()
    or assembly_id = public.chms_current_assembly()
  );
