-- ============================================================================
-- Buoho District CHMS — Additive Full Schema Migration (001)
-- Safe to run on an existing Supabase PostgreSQL project.
-- Non-destructive: uses CREATE TABLE IF NOT EXISTS / ADD COLUMN IF NOT EXISTS.
--
-- Rollback note:
--   To reverse ONLY newly added objects, drop the new tables (documents,
--   minutes_records, report_templates, tithe_records, financial_transactions,
--   finance_categories, follow_up_tasks, visitation_records, visitation_plans,
--   attendance_entries, ministry_members, ministries, household_members,
--   households, app_settings) in reverse dependency order. Never drop existing
--   members/officers/assemblies/returns data in production without a pg_dump backup.
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. Organization hierarchy & internationalized settings
-- ----------------------------------------------------------------------------
create table if not exists public.districts (
  id text primary key,
  name text not null,
  code text,
  area_name text,
  national_hq_name text default 'The Church of Pentecost',
  country text default 'Ghana',
  region text,
  pastor_name text,
  clerk_name text,
  headquarters_assembly text,
  address text,
  phone text,
  email text,
  currency_code text default 'GHS',
  currency_symbol text default 'GH₵',
  timezone text default 'Africa/Accra',
  date_format text default 'YYYY-MM-DD',
  logo_url text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.app_settings (
  id text primary key default 'default',
  organization_name text not null default 'The Church of Pentecost',
  area_name text default 'Suame Area',
  district_name text default 'Buoho District',
  district_code text default 'BUO-DIST',
  country text default 'Ghana',
  region text default 'Ashanti Region',
  headquarters_assembly text default 'Buoho Central Assembly',
  pastor_name text,
  clerk_name text,
  contact_phone text,
  contact_email text,
  currency_code text default 'GHS',
  currency_symbol text default 'GH₵',
  timezone text default 'Africa/Accra',
  date_format text default 'YYYY-MM-DD',
  logo_label text default 'BUOHO DISTRICT',
  logo_url text,
  updated_at timestamptz default now()
);

-- Ensure local_assemblies supports new columns cleanly
alter table if exists public.local_assemblies
  add column if not exists community text,
  add column if not exists presiding_elder_officer_id text,
  add column if not exists email text,
  add column if not exists status text default 'Active',
  add column if not exists verification_status text default 'Pending Verification',
  add column if not exists gps_lat double precision,
  add column if not exists gps_lng double precision,
  add column if not exists gps_accuracy double precision,
  add column if not exists notes text;

-- Ensure system_users allows local_secretary and supports serverless scrypt auth + avatar
alter table if exists public.system_users
  add column if not exists avatar text,
  add column if not exists auth_user_id uuid unique,
  add column if not exists linked_officer_id text,
  add column if not exists password_hash text,
  add column if not exists password_reset_required boolean default false;

do $$
begin
  if exists (
    select 1 from information_schema.table_constraints
    where table_name = 'system_users' and constraint_name = 'system_users_role_check'
  ) then
    alter table public.system_users drop constraint system_users_role_check;
  end if;
  if exists (select 1 from information_schema.tables where table_name = 'system_users') then
    alter table public.system_users add constraint system_users_role_check
      check (role in ('superadmin', 'district_pastor', 'district_clerk', 'local_presiding_elder', 'local_secretary'));
  end if;
end $$;

-- ----------------------------------------------------------------------------
-- 2. Households & Family Relationships
-- ----------------------------------------------------------------------------
create table if not exists public.households (
  id text primary key,
  household_code text not null,
  name text not null,
  district_id text not null,
  local_assembly_id text not null,
  local_assembly_name text,
  community text,
  residential_address text,
  digital_address text,
  landmark text,
  directions text,
  gps_lat double precision,
  gps_lng double precision,
  gps_accuracy double precision,
  gps_captured_at timestamptz,
  head_member_id text,
  head_name text,
  primary_phone text,
  notes text,
  verification_status text not null default 'Unverified',
  verification_issues jsonb default '[]'::jsonb,
  data_origin text default 'field_collection',
  is_draft boolean default false,
  recorded_by_user_id text,
  recorded_by_name text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists idx_households_assembly on public.households (local_assembly_id);
create index if not exists idx_households_district on public.households (district_id);

-- Extend members table with full profile & photo fields
alter table if exists public.members
  add column if not exists member_code text,
  add column if not exists first_name text,
  add column if not exists last_name text,
  add column if not exists date_of_birth date,
  add column if not exists approximate_age integer,
  add column if not exists nationality text,
  add column if not exists alternate_phone text,
  add column if not exists household_id text,
  add column if not exists relationship_to_head text,
  add column if not exists date_converted date,
  add column if not exists date_baptized date,
  add column if not exists previous_church text,
  add column if not exists digital_address text,
  add column if not exists education_level text,
  add column if not exists employment_status text,
  add column if not exists skills jsonb default '[]'::jsonb,
  add column if not exists emergency_contact_name text,
  add column if not exists emergency_contact_phone text,
  add column if not exists next_of_kin_name text,
  add column if not exists next_of_kin_phone text,
  add column if not exists photo_url text,
  add column if not exists verification_status text default 'Unverified',
  add column if not exists verification_issues jsonb default '[]'::jsonb,
  add column if not exists data_origin text default 'manual',
  add column if not exists recorded_by text,
  add column if not exists updated_at timestamptz default now();

create table if not exists public.household_members (
  id text primary key,
  household_id text not null references public.households(id) on delete cascade,
  member_id text not null,
  relationship_to_head text not null,
  is_head boolean default false,
  guardian_member_id text,
  notes text,
  created_at timestamptz default now(),
  unique (household_id, member_id)
);

-- Extend church_officers with verification flags & origin
alter table if exists public.church_officers
  add column if not exists verification_status text default 'Pending Verification',
  add column if not exists verification_issues jsonb default '[]'::jsonb,
  add column if not exists data_origin text default 'imported',
  add column if not exists updated_at timestamptz default now();

-- ----------------------------------------------------------------------------
-- 3. Ministries & Membership
-- ----------------------------------------------------------------------------
create table if not exists public.ministries (
  id text primary key,
  name text not null,
  code text not null,
  description text,
  district_id text not null,
  local_assembly_id text,
  leader_name text,
  leader_officer_id text,
  secretary_name text,
  meeting_schedule text,
  status text default 'Active',
  created_at timestamptz default now()
);

create table if not exists public.ministry_members (
  id text primary key,
  ministry_id text not null references public.ministries(id) on delete cascade,
  member_id text not null,
  role_in_ministry text default 'Member',
  joined_at date default current_date,
  status text default 'Active',
  unique (ministry_id, member_id)
);

-- ----------------------------------------------------------------------------
-- 4. Attendance Sessions & Individual Entries
-- ----------------------------------------------------------------------------
alter table if exists public.attendance_records
  add column if not exists district_id text default 'dist-buoho',
  add column if not exists mode text default 'aggregate',
  add column if not exists visitors integer default 0,
  add column if not exists absent_count integer default 0,
  add column if not exists excused_count integer default 0,
  add column if not exists notes text,
  add column if not exists verified_by text,
  add column if not exists verified_at timestamptz,
  add column if not exists recorded_by_user_id text;

-- Ensure new attendance defaults to unverified and welfare declared_total can be null
alter table if exists public.attendance_records alter column verified set default false;
alter table if exists public.welfare_events alter column declared_total drop not null;

-- Relax members gender/membership_status checks to allow Unknown / Visitor / Inactive
do $$
begin
  if exists (select 1 from information_schema.table_constraints where table_name = 'members' and constraint_name = 'members_gender_check') then
    alter table public.members drop constraint members_gender_check;
    alter table public.members add constraint members_gender_check check (gender in ('Male', 'Female', 'Unknown'));
  end if;
  if exists (select 1 from information_schema.table_constraints where table_name = 'members' and constraint_name = 'members_membership_status_check') then
    alter table public.members drop constraint members_membership_status_check;
    alter table public.members add constraint members_membership_status_check
      check (membership_status in ('Full Member', 'New Convert', 'Visitor', 'Transferred In', 'Transferred Out', 'Inactive'));
  end if;
  if exists (select 1 from information_schema.table_constraints where table_name = 'church_officers' and constraint_name = 'church_officers_status_check') then
    alter table public.church_officers drop constraint church_officers_status_check;
    alter table public.church_officers add constraint church_officers_status_check
      check (status in ('Active', 'On Leave', 'Emeritus', 'Archived'));
  end if;
end $$;

create table if not exists public.attendance_entries (
  id text primary key,
  session_id text not null,
  member_id text,
  member_name text not null,
  gender text,
  age_class text,
  status text not null check (status in ('Present', 'Absent', 'Excused', 'Visitor')),
  notes text,
  marked_at timestamptz default now()
);
create index if not exists idx_attendance_entries_session on public.attendance_entries (session_id);

-- ----------------------------------------------------------------------------
-- 5. District Visitation Management System (DVMS)
-- ----------------------------------------------------------------------------
create table if not exists public.visitation_plans (
  id text primary key,
  title text not null,
  purpose text not null,
  district_id text not null,
  local_assembly_id text not null,
  local_assembly_name text,
  household_id text,
  household_name text,
  member_id text,
  member_name text,
  scheduled_date date not null,
  scheduled_time text,
  assigned_team jsonb default '[]'::jsonb,
  lead_officer_name text,
  status text not null default 'Planned',
  priority text default 'Normal',
  notes text,
  created_by text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.visitation_records (
  id text primary key,
  plan_id text,
  district_id text not null,
  local_assembly_id text not null,
  local_assembly_name text,
  household_id text,
  household_name text,
  member_id text,
  member_name text,
  visit_date date not null,
  started_at timestamptz,
  arrived_at timestamptz,
  completed_at timestamptz,
  team_members jsonb default '[]'::jsonb,
  present_members jsonb default '[]'::jsonb,
  absent_members jsonb default '[]'::jsonb,
  purpose text not null,
  summary text not null,
  prayer_requests text,
  counseling_notes text,
  follow_up_required boolean default false,
  next_visit_date date,
  gps_lat double precision,
  gps_lng double precision,
  gps_accuracy double precision,
  recorded_by text,
  created_at timestamptz default now()
);

create table if not exists public.follow_up_tasks (
  id text primary key,
  visitation_record_id text,
  district_id text not null,
  local_assembly_id text not null,
  local_assembly_name text,
  household_id text,
  member_id text,
  subject_name text not null,
  title text not null,
  details text,
  assigned_to text not null,
  due_date date not null,
  priority text default 'Normal',
  status text default 'Open',
  completed_at timestamptz,
  resolution_notes text,
  created_at timestamptz default now()
);

-- ----------------------------------------------------------------------------
-- 6. Finance & Tithe Management
-- ----------------------------------------------------------------------------
create table if not exists public.finance_categories (
  id text primary key,
  name text not null,
  type text not null check (type in ('Income', 'Expense')),
  code text not null,
  description text,
  is_system boolean default false
);

create table if not exists public.financial_transactions (
  id text primary key,
  reference_number text not null unique,
  district_id text not null,
  local_assembly_id text,
  local_assembly_name text,
  type text not null check (type in ('Income', 'Expense')),
  category_id text not null,
  category_name text not null,
  amount numeric(12, 2) not null check (amount >= 0),
  currency text default 'GHS',
  date date not null,
  payment_method text not null,
  payer_or_payee text,
  description text not null,
  recorded_by text,
  verification_status text default 'Pending Verification',
  verified_by text,
  verified_at timestamptz,
  locked_at timestamptz,
  created_at timestamptz default now()
);

create table if not exists public.tithe_records (
  id text primary key,
  receipt_number text not null unique,
  district_id text not null,
  local_assembly_id text not null,
  local_assembly_name text,
  member_id text,
  contributor_name text not null,
  amount numeric(12, 2) not null check (amount >= 0),
  currency text default 'GHS',
  period_month text not null,
  date_paid date not null,
  payment_method text not null,
  notes text,
  recorded_by text,
  verification_status text default 'Pending Verification',
  verified_by text,
  created_at timestamptz default now()
);

-- ----------------------------------------------------------------------------
-- 7. Minutes, Documents & Templates
-- ----------------------------------------------------------------------------
create table if not exists public.minutes_records (
  id text primary key,
  reference_number text not null,
  title text not null,
  meeting_type text not null,
  meeting_date date not null,
  district_id text not null,
  local_assembly_id text,
  local_assembly_name text,
  venue text,
  chairperson text,
  secretary text,
  attendees jsonb default '[]'::jsonb,
  agenda text,
  discussion text,
  decisions text,
  action_items jsonb default '[]'::jsonb,
  status text default 'Draft',
  approved_by text,
  approved_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.documents (
  id text primary key,
  title text not null,
  category text not null,
  file_name text not null,
  file_type text not null,
  file_size_bytes bigint not null,
  storage_path text,
  district_id text not null,
  local_assembly_id text,
  local_assembly_name text,
  visibility text not null default 'district' check (visibility in ('district', 'local', 'restricted')),
  description text,
  uploaded_by text,
  created_at timestamptz default now()
);

create table if not exists public.report_templates (
  id text primary key,
  name text not null,
  category text not null,
  description text,
  fields jsonb not null default '[]'::jsonb,
  default_header text,
  is_system boolean default false,
  created_at timestamptz default now()
);

-- ----------------------------------------------------------------------------
-- 8. Row Level Security (RLS) Helpers & Policies
--    Requires Supabase Auth linked via system_users.auth_user_id = auth.uid()
-- ----------------------------------------------------------------------------
create or replace function public.chms_current_role()
returns text language sql stable security definer as $$
  select role from public.system_users where auth_user_id = auth.uid() and status = 'active' limit 1;
$$;

create or replace function public.chms_current_district()
returns text language sql stable security definer as $$
  select district_id from public.system_users where auth_user_id = auth.uid() and status = 'active' limit 1;
$$;

create or replace function public.chms_current_assembly()
returns text language sql stable security definer as $$
  select assembly_id from public.system_users where auth_user_id = auth.uid() and status = 'active' limit 1;
$$;

create or replace function public.chms_is_district_staff()
returns boolean language sql stable security definer as $$
  select public.chms_current_role() in ('superadmin', 'district_pastor', 'district_clerk');
$$;

-- Enable RLS on all new tables
alter table public.districts enable row level security;
alter table public.app_settings enable row level security;
alter table public.households enable row level security;
alter table public.household_members enable row level security;
alter table public.ministries enable row level security;
alter table public.ministry_members enable row level security;
alter table public.attendance_entries enable row level security;
alter table public.visitation_plans enable row level security;
alter table public.visitation_records enable row level security;
alter table public.follow_up_tasks enable row level security;
alter table public.finance_categories enable row level security;
alter table public.financial_transactions enable row level security;
alter table public.tithe_records enable row level security;
alter table public.minutes_records enable row level security;
alter table public.documents enable row level security;
alter table public.report_templates enable row level security;

-- Jurisdiction-scoped policies (idempotent drop/create)
do $$
declare
  tbl text;
  scoped_tables text[] := array[
    'households', 'visitation_plans', 'visitation_records', 'follow_up_tasks',
    'financial_transactions', 'tithe_records', 'minutes_records', 'documents'
  ];
begin
  foreach tbl in array scoped_tables loop
    execute format('drop policy if exists "%s_select_scoped" on public.%I', tbl, tbl);
    execute format('drop policy if exists "%s_insert_scoped" on public.%I', tbl, tbl);
    execute format('drop policy if exists "%s_update_scoped" on public.%I', tbl, tbl);
    execute format('drop policy if exists "%s_delete_admin" on public.%I', tbl, tbl);

    execute format(
      'create policy "%s_select_scoped" on public.%I for select using (
        public.chms_current_role() = ''superadmin''
        or (district_id = public.chms_current_district() and public.chms_is_district_staff())
        or (local_assembly_id = public.chms_current_assembly())
      )', tbl, tbl
    );

    execute format(
      'create policy "%s_insert_scoped" on public.%I for insert with check (
        public.chms_current_role() = ''superadmin''
        or (district_id = public.chms_current_district() and public.chms_is_district_staff())
        or (local_assembly_id = public.chms_current_assembly())
      )', tbl, tbl
    );

    execute format(
      'create policy "%s_update_scoped" on public.%I for update using (
        public.chms_current_role() = ''superadmin''
        or (district_id = public.chms_current_district() and public.chms_is_district_staff())
        or (local_assembly_id = public.chms_current_assembly())
      )', tbl, tbl
    );

    execute format(
      'create policy "%s_delete_admin" on public.%I for delete using (
        public.chms_current_role() = ''superadmin''
      )', tbl, tbl
    );
  end loop;
end $$;

-- Read policies for reference/config tables
drop policy if exists "settings_select_auth" on public.app_settings;
create policy "settings_select_auth" on public.app_settings for select using (public.chms_current_role() is not null);
drop policy if exists "settings_write_admin" on public.app_settings;
create policy "settings_write_admin" on public.app_settings for all using (public.chms_current_role() = 'superadmin');

drop policy if exists "districts_select_auth" on public.districts;
create policy "districts_select_auth" on public.districts for select using (public.chms_current_role() is not null);
drop policy if exists "districts_write_admin" on public.districts;
create policy "districts_write_admin" on public.districts for all using (public.chms_current_role() = 'superadmin');

drop policy if exists "fin_cats_select_auth" on public.finance_categories;
create policy "fin_cats_select_auth" on public.finance_categories for select using (public.chms_current_role() is not null);
drop policy if exists "fin_cats_write_staff" on public.finance_categories;
create policy "fin_cats_write_staff" on public.finance_categories for all using (public.chms_current_role() in ('superadmin', 'district_clerk'));

drop policy if exists "templates_select_auth" on public.report_templates;
create policy "templates_select_auth" on public.report_templates for select using (public.chms_current_role() is not null);
drop policy if exists "templates_write_staff" on public.report_templates;
create policy "templates_write_staff" on public.report_templates for all using (public.chms_is_district_staff());

-- Fix missing write policies on existing core tables if present
do $$
begin
  if exists (select 1 from information_schema.tables where table_name = 'members') then
    drop policy if exists "members_write_scoped" on public.members;
    create policy "members_write_scoped" on public.members for all using (
      public.chms_current_role() = 'superadmin'
      or (district_id = public.chms_current_district() and public.chms_is_district_staff())
      or (local_assembly_id = public.chms_current_assembly())
    );
  end if;
  if exists (select 1 from information_schema.tables where table_name = 'church_officers') then
    drop policy if exists "officers_write_staff" on public.church_officers;
    create policy "officers_write_staff" on public.church_officers for all using (
      public.chms_current_role() in ('superadmin', 'district_clerk')
    );
  end if;
  if exists (select 1 from information_schema.tables where table_name = 'local_assemblies') then
    drop policy if exists "assemblies_write_staff" on public.local_assemblies;
    create policy "assemblies_write_staff" on public.local_assemblies for all using (
      public.chms_current_role() in ('superadmin', 'district_clerk')
    );
  end if;
  if exists (select 1 from information_schema.tables where table_name = 'welfare_events') then
    drop policy if exists "welfare_events_select_staff" on public.welfare_events;
    create policy "welfare_events_select_staff" on public.welfare_events for select using (public.chms_is_district_staff());
    drop policy if exists "welfare_events_write_staff" on public.welfare_events;
    create policy "welfare_events_write_staff" on public.welfare_events for all using (public.chms_is_district_staff());
  end if;
  if exists (select 1 from information_schema.tables where table_name = 'welfare_contributions') then
    drop policy if exists "welfare_contrib_select_staff" on public.welfare_contributions;
    create policy "welfare_contrib_select_staff" on public.welfare_contributions for select using (public.chms_is_district_staff());
    drop policy if exists "welfare_contrib_write_staff" on public.welfare_contributions;
    create policy "welfare_contrib_write_staff" on public.welfare_contributions for all using (public.chms_is_district_staff());
  end if;
  if exists (select 1 from information_schema.tables where table_name = 'attendance_records') then
    drop policy if exists "attendance_write_scoped" on public.attendance_records;
    create policy "attendance_write_scoped" on public.attendance_records for all using (
      public.chms_current_role() = 'superadmin'
      or public.chms_is_district_staff()
      or local_assembly_id = public.chms_current_assembly()
    );
  end if;
  if exists (select 1 from information_schema.tables where table_name = 'audit_logs') then
    drop policy if exists "audit_select_admin" on public.audit_logs;
    create policy "audit_select_admin" on public.audit_logs for select using (public.chms_current_role() = 'superadmin');
    drop policy if exists "audit_insert_auth" on public.audit_logs;
    create policy "audit_insert_auth" on public.audit_logs for insert with check (public.chms_current_role() is not null);
  end if;
end $$;
