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

### 1. Configure Firebase (Auth, Firestore & Storage)
1. Open your project in the [Firebase Console](https://console.firebase.google.com/).
2. Enable **Authentication → Sign-in method → Email/Password** so username/password login works for all 4 portals.
3. Review and deploy the included security rules and indexes:
   - [`firestore.rules`](./firestore.rules) — strict RBAC, district/assembly isolation, terminal state locking, append-only audit logs
   - [`firestore.indexes.json`](./firestore.indexes.json) — composite indexes for directory, attendance, visitation, finance, and draft queries
   - [`storage.rules`](./storage.rules) — MIME/size-validated Storage access for branding, member photos, and official documents
4. First-time Superadmin setup creates `/system/bootstrap` and `/users/{uid}` atomically. Once initialized, setup is permanently locked; signing out never removes any account or flag.

### 2. Configure Vercel Environment Variables
In **Vercel Project Settings → Environment Variables**, add the public Firebase web config:

```env
VITE_FIREBASE_API_KEY=your-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
VITE_FIREBASE_APP_ID=your-app-id
VITE_FIREBASE_DATABASE_ID=(default)
```

Optional **server-only** variables (never prefix with `VITE_`):

```env
SESSION_SECRET=generate-a-long-random-string
GEMINI_API_KEY=your-gemini-api-key
```

- `GEMINI_API_KEY` is optional; without it, WhatsApp welfare extraction automatically falls back to deterministic local parsing.
- If migrating from a legacy Supabase JSON export, validate and inspect duplicates safely with:
  ```bash
  npx tsx scripts/migrate-supabase-to-firebase.ts --input ./backup.json --dry-run --report ./migration-report.json
  ```
- Historical SQL schemas remain archived under `supabase/` for audit comparison and are not imported by the application.

### 3. Push to GitHub & Import in Vercel
```bash
git add .
git commit -m "Migrate Buoho District CHMS backend to Firebase"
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
