# Buoho District Church Management System (CHMS)
**The Church of Pentecost — Suame Area, Ghana**

A production-ready Church Management System designed for Pentecostal church administration, membership registry, pastoral shepherding, officer directory, service attendance administration, smart WhatsApp officer welfare reconciliation, and official district return compilation.

---

## 🏛️ The 4 Authorized Portals & Credentials

The system operates 4 distinct portals governed by role and jurisdiction boundaries:

| Portal | Role | Username | Password | Jurisdiction | Primary Capabilities |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1. Superadmin** | `superadmin` | `admin` | `admin123` | Global (All assemblies) | System health, user accounts provisioning, audit logs, Supabase database configuration & baseline sync |
| **2. Dist. Pastor** | `district_pastor` | `pastor.appiah` | `pastor123` | District-wide | Pastoral oversight, flock shepherding, new converts, district officers, **Officers Welfare (WhatsApp)**, district reports & returns |
| **3. Secretariat** | `district_clerk` | `clerk.owusu` | `clerk123` | District-wide | Data compilation across all 5 local assemblies, smart WhatsApp welfare parsing, return submission & validation, PDF export |
| **4. Local Presiding Elder** | `local_presiding_elder` | `elder.mensah` | `elder123` | Local Assembly (Buoho Central) | Local membership registry, new converts tracking, weekly service attendance, drafting local returns for secretariat |

---

## 🚀 One-Click Supabase Integration & Deployment

This application is ready to be pushed to **GitHub** and deployed to **Vercel** with **Supabase PostgreSQL**.

### Step 1: Run Supabase SQL Schema
1. Open your [Supabase Dashboard](https://database.new) and create a project.
2. In the Supabase **SQL Editor**, open and execute the script in [`supabase/schema.sql`](./supabase/schema.sql).
3. This creates all 10 tables (`districts`, `local_assemblies`, `system_users`, `church_officers`, `members`, `attendance_records`, `welfare_events`, `welfare_contributions`, `report_returns`, `audit_logs`) with Row Level Security (RLS) policies and initial district data.

### Step 2: Configure Environment Variables in Vercel
In your Vercel Project Settings > **Environment Variables**, add:
```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key
GEMINI_API_KEY=your-gemini-api-key # Optional for AI WhatsApp welfare parsing
```

### Step 3: Push to GitHub & Deploy
```bash
git add .
git commit -m "Buoho District CHMS production release"
git push origin main
```
Vercel will automatically build and deploy the application.

---

## 📱 Mobile & Tablet Responsive Architecture
- Responsive drawer navigation and adaptive sidebar on tablets and phones.
- Dynamic mobile bottom action bar customized to active portal.
- Full card-view fallbacks for directories and tables on mobile handsets.
- Real PDF export for official monthly returns and welfare contribution ledgers via jsPDF.

---

## 📜 Ecclesiastical Baseline
- **District**: Buoho District
- **Area**: Suame Area
- **Assemblies**: Buoho Central, Ayigya, Afrancho, Tetrem, Bremang Extension
- **District Minister**: Ps. Thomas Appiah
- **District Clerk**: Bro. Daniel Owusu
- **Headquarters Assembly**: Buoho Central Assembly
