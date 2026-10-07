-- ============================================================
-- BUOHO DISTRICT CHURCH MANAGEMENT SYSTEM (CHMS)
-- SUPABASE POSTGRESQL PRODUCTION DDL SCHEMA
-- ============================================================

-- 1. Districts
CREATE TABLE IF NOT EXISTS public.districts (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    area_name TEXT NOT NULL,
    pastor_name TEXT NOT NULL,
    clerk_name TEXT NOT NULL,
    headquarters_assembly TEXT NOT NULL,
    phone TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Local Assemblies
CREATE TABLE IF NOT EXISTS public.local_assemblies (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    code TEXT NOT NULL UNIQUE,
    district_id TEXT REFERENCES public.districts(id) ON DELETE CASCADE,
    district_name TEXT NOT NULL,
    location TEXT NOT NULL,
    presiding_elder_name TEXT NOT NULL,
    secretary_name TEXT NOT NULL,
    phone TEXT,
    established_year INT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. System Users (Login Accounts)
CREATE TABLE IF NOT EXISTS public.system_users (
    id TEXT PRIMARY KEY,
    username TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    role TEXT NOT NULL CHECK (role IN ('superadmin', 'district_pastor', 'district_clerk', 'local_presiding_elder')),
    portal_type TEXT NOT NULL CHECK (portal_type IN ('superadmin', 'district_pastor', 'district_secretariat', 'local_assembly')),
    jurisdiction_level TEXT NOT NULL CHECK (jurisdiction_level IN ('global', 'district', 'local')),
    district_id TEXT REFERENCES public.districts(id),
    district_name TEXT,
    assembly_id TEXT REFERENCES public.local_assemblies(id),
    assembly_name TEXT,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'locked', 'inactive')),
    last_login TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Church Officers Directory (Ecclesiastical Officers)
CREATE TABLE IF NOT EXISTS public.church_officers (
    id TEXT PRIMARY KEY,
    full_name TEXT NOT NULL,
    gender TEXT NOT NULL CHECK (gender IN ('Male', 'Female')),
    phone TEXT,
    email TEXT,
    officer_role TEXT NOT NULL CHECK (officer_role IN ('Pastor', 'Pastor''s Wife', 'Presiding Elder', 'Elder', 'Deacon', 'Deaconess')),
    district_id TEXT REFERENCES public.districts(id),
    district_name TEXT NOT NULL,
    local_assembly_id TEXT REFERENCES public.local_assemblies(id),
    local_assembly_name TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'On Leave', 'Emeritus')),
    date_ordained DATE,
    notes TEXT,
    photo_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Members (Single Source of Truth)
CREATE TABLE IF NOT EXISTS public.members (
    id TEXT PRIMARY KEY,
    full_name TEXT NOT NULL,
    gender TEXT NOT NULL CHECK (gender IN ('Male', 'Female')),
    phone TEXT,
    email TEXT,
    local_assembly_id TEXT REFERENCES public.local_assemblies(id),
    local_assembly_name TEXT NOT NULL,
    district_id TEXT REFERENCES public.districts(id),
    membership_status TEXT NOT NULL CHECK (membership_status IN ('Full Member', 'New Convert', 'Transferred In', 'Transferred Out')),
    age_class TEXT NOT NULL CHECK (age_class IN ('Adult', 'Teen', 'Child')),
    date_joined DATE NOT NULL DEFAULT CURRENT_DATE,
    address TEXT,
    occupation TEXT,
    marital_status TEXT,
    water_baptized BOOLEAN DEFAULT FALSE,
    holy_ghost_baptized BOOLEAN DEFAULT FALSE,
    communicant BOOLEAN DEFAULT FALSE,
    pastoral_notes TEXT,
    last_visited DATE,
    follow_up_needed BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Service Attendance Records
CREATE TABLE IF NOT EXISTS public.attendance_records (
    id TEXT PRIMARY KEY,
    service_type TEXT NOT NULL,
    date DATE NOT NULL,
    local_assembly_id TEXT REFERENCES public.local_assemblies(id),
    local_assembly_name TEXT NOT NULL,
    adult_men INT DEFAULT 0,
    adult_women INT DEFAULT 0,
    youth INT DEFAULT 0,
    children INT DEFAULT 0,
    total INT NOT NULL,
    verified BOOLEAN DEFAULT TRUE,
    recorded_by TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Welfare Events
CREATE TABLE IF NOT EXISTS public.welfare_events (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    event_type TEXT NOT NULL,
    recipient TEXT NOT NULL,
    declared_total NUMERIC(10,2) NOT NULL,
    calculated_total NUMERIC(10,2) NOT NULL,
    reconciled BOOLEAN DEFAULT TRUE,
    difference NUMERIC(10,2) DEFAULT 0,
    payment_info TEXT,
    raw_whatsapp_text TEXT,
    status TEXT NOT NULL DEFAULT 'Draft' CHECK (status IN ('Draft', 'Under Review', 'Verified', 'Locked')),
    locked_at TIMESTAMPTZ,
    locked_by TEXT,
    local_assembly_id TEXT REFERENCES public.local_assemblies(id),
    district_id TEXT REFERENCES public.districts(id),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. Welfare Contributions (Itemized WhatsApp lines)
CREATE TABLE IF NOT EXISTS public.welfare_contributions (
    id TEXT PRIMARY KEY,
    welfare_event_id TEXT REFERENCES public.welfare_events(id) ON DELETE CASCADE,
    raw_line TEXT,
    contributor_name TEXT NOT NULL,
    matched_officer_id TEXT REFERENCES public.church_officers(id),
    matched_officer_name TEXT,
    matched_local_assembly TEXT,
    match_status TEXT NOT NULL CHECK (match_status IN ('MATCHED', 'JOINT', 'UNMATCHED')),
    amount NUMERIC(10,2) NOT NULL,
    is_joint BOOLEAN DEFAULT FALSE,
    payment_status TEXT NOT NULL DEFAULT 'Declared' CHECK (payment_status IN ('Declared', 'Received & Verified')),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. Reports & District Returns
CREATE TABLE IF NOT EXISTS public.report_returns (
    id TEXT PRIMARY KEY,
    return_number TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    return_type TEXT NOT NULL,
    period TEXT NOT NULL,
    jurisdiction_level TEXT NOT NULL CHECK (jurisdiction_level IN ('district', 'local')),
    local_assembly_id TEXT REFERENCES public.local_assemblies(id),
    local_assembly_name TEXT,
    district_name TEXT NOT NULL,
    submitted_by TEXT NOT NULL,
    submitted_role TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Submitted' CHECK (status IN ('Draft', 'Submitted', 'Approved')),
    data_summary JSONB NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 10. Security Audit Logs
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id TEXT PRIMARY KEY,
    timestamp TIMESTAMPTZ DEFAULT NOW(),
    user_id TEXT,
    user_name TEXT NOT NULL,
    role TEXT NOT NULL,
    action TEXT NOT NULL,
    module TEXT NOT NULL,
    details TEXT NOT NULL,
    severity TEXT NOT NULL DEFAULT 'info' CHECK (severity IN ('info', 'warning', 'critical'))
);

-- INDEXES
CREATE INDEX IF NOT EXISTS idx_members_assembly ON public.members(local_assembly_id);
CREATE INDEX IF NOT EXISTS idx_officers_assembly ON public.church_officers(local_assembly_id);
CREATE INDEX IF NOT EXISTS idx_attendance_assembly_date ON public.attendance_records(local_assembly_id, date);
CREATE INDEX IF NOT EXISTS idx_welfare_event ON public.welfare_contributions(welfare_event_id);
CREATE INDEX IF NOT EXISTS idx_audit_timestamp ON public.audit_logs(timestamp DESC);

-- ROW LEVEL SECURITY (RLS) POLICIES
ALTER TABLE public.districts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.local_assemblies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.church_officers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.welfare_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.welfare_contributions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.report_returns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Allow read/write for authenticated and anon app client operations
CREATE POLICY "Public read for local assemblies" ON public.local_assemblies FOR SELECT USING (true);
CREATE POLICY "Public read for church officers" ON public.church_officers FOR SELECT USING (true);
CREATE POLICY "Public read for members" ON public.members FOR SELECT USING (true);
CREATE POLICY "Public read for welfare" ON public.welfare_events FOR SELECT USING (true);
CREATE POLICY "Public read for returns" ON public.report_returns FOR SELECT USING (true);
