# Buoho District Church Management System (CHMS)

**The Church of Pentecost — Suame Area, Ghana**

A mobile-first, offline-capable Church Management System built for house-to-house household data collection, membership care, officer administration, pastoral visitation (DVMS), service attendance, finance & tithe tracking, WhatsApp officers welfare reconciliation, minutes & documents, and official PDF reporting.

---

## Portals & Access Control

The system operates **4 portals** governed by server-authenticated roles and jurisdiction boundaries (no role picker on login, no hardcoded demo passwords):

| Portal | Role(s) | Scope | Primary Responsibilities |
| :--- | :--- | :--- | :--- |
| **1. Superadmin** | `superadmin` | Global | System settings, branding/logo, user account provisioning, password resets, audit logs, perspective switching |
| **2. District Pastor** | `district_pastor` | District-wide | Pastoral oversight, households, visitation planning/follow-ups, officers, attendance verification, welfare & reports |
| **3. District Secretariat** | `district_clerk` | District-wide | Returns compilation, officer records & data verification, welfare reconciliation, finance ledger & audit PDFs |
| **4. Local Assembly** | `local_presiding_elder`, `local_secretary` | Single assigned assembly | House-to-house collection, local households/members, attendance recording, local visitation, draft returns |

On first launch when no administrator exists, the sign-in screen presents a one-time **Create Administrator** setup form to initialize your Superadmin account securely using `scrypt` password hashing.

---

## 13 Buoho District Local Assemblies

Buoho Central · Sasa · Revival · Victory · English · Miracle · Bethel · Wioso · Atrama · Ampabame · Bomso · Maranatha · Akrowa

---

## Deploying to GitHub & Vercel

This repository is structured for **zero-config Vercel deployment** (Vite frontend in `dist/` + serverless API functions in `/api/*`).

### 1. Run Supabase SQL Migrations (Recommended for Durable Cloud Storage)
1. Create or open your project in the [Supabase Dashboard](https://supabase.com/dashboard).
2. In the **SQL Editor**, run:
   - [`supabase/schema.sql`](./supabase/schema.sql) (if starting from an empty database)
   - [`supabase/migrations/001_full_chms_schema.sql`](./supabase/migrations/001_full_chms_schema.sql) (safe additive migration adding households, relationships, visitation, ministries, finance/tithe, minutes, documents, `local_secretary`, `password_hash`, and jurisdiction-aware RLS policies)

### 2. Configure Vercel Environment Variables
In **Vercel Project Settings → Environment Variables**, add:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
SESSION_SECRET=generate-a-long-random-string
GEMINI_API_KEY=your-gemini-api-key
```

- `SUPABASE_SERVICE_ROLE_KEY` enables durable server-side user accounts on Vercel serverless functions (`public.system_users`). Keep it **server-only** (never prefix with `VITE_`).
- `SESSION_SECRET` ensures Bearer session tokens remain valid across Vercel serverless cold starts.
- `GEMINI_API_KEY` is optional; without it, WhatsApp welfare extraction automatically falls back to deterministic local parsing.

### 3. Push to GitHub & Import in Vercel
```bash
git add .
git commit -m "Production-ready Buoho District CHMS"
git push origin main
```

Vercel detects Vite automatically (`buildCommand: npm run build`, `outputDirectory: dist`) and exposes all `/api/*` serverless routes.

---

## Local Development

```bash
npm install
cp .env.example .env
npm run dev
```

Run `npm run lint` (`tsc --noEmit`) and `npm run build` before pushing changes.
