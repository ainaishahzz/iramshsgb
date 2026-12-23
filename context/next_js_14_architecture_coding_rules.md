# Next.js 14 (App Router) Architecture & Antigravity Implementation Guide

## 1. Recommended Directory Structure
```text
irams/
├── prisma/ (or database/)
│   ├── schema.sql               # XAMPP MySQL DDL & seed data
│   └── seed.ts                  # Initial categories, sample HSgB assets, and test accounts
├── src/
│   ├── app/
│   │   ├── (auth)/
│   │   │   ├── login/page.tsx
│   │   │   └── register/page.tsx
│   │   ├── (dashboard)/
│   │   │   ├── layout.tsx       # Role-aware sidebar, topbar, notification bell
│   │   │   ├── dashboard/page.tsx
│   │   │   ├── complaints/
│   │   │   │   ├── page.tsx     # Searchable, filterable complaint list
│   │   │   │   ├── new/page.tsx # Digital Borang Aduan IT form
│   │   │   │   └── [id]/page.tsx # Detailed ticket view: timeline, assign, escalate, resolve, feedback
│   │   │   ├── assets/page.tsx  # ICT asset registry (IT Staff & Contractor)
│   │   │   ├── reports/page.tsx # Monthly KPI & category reports + CSV/Print export (IT Staff)
│   │   │   └── users/page.tsx   # User & role management (IT Staff)
│   │   ├── api/
│   │   │   ├── auth/[...]/route.ts
│   │   │   ├── complaints/route.ts
│   │   │   ├── complaints/[id]/route.ts
│   │   │   ├── complaints/[id]/allocate/route.ts
│   │   │   ├── complaints/[id]/progress/route.ts
│   │   │   ├── complaints/[id]/resolve/route.ts
│   │   │   ├── complaints/[id]/feedback/route.ts
│   │   │   ├── assets/route.ts
│   │   │   ├── notifications/route.ts
│   │   │   └── reports/route.ts
│   │   ├── layout.tsx
│   │   └── page.tsx             # Redirects to /dashboard or /login
│   ├── components/
│   │   ├── ui/                  # Reusable TailwindCSS badges, modals, cards, tables
│   │   ├── forms/               # ComplaintForm, ResolutionForm, AllocationModal, FeedbackForm
│   │   ├── dashboard/           # KpiCards, SlaAlertsPanel, StatusDistributionChart
│   │   └── layout/              # Sidebar, Navbar, NotificationDropdown
│   ├── lib/
│   │   ├── db.ts                # MySQL connection pool (mysql2/promise) for XAMPP
│   │   ├── auth.ts              # Session helpers, password hashing, RBAC guards
│   │   ├── sla.ts               # SLA deadline calculation & overdue detection helpers
│   │   └── validators.ts        # Input validation schemas
│   └── types/
│       └── irams.ts             # TypeScript interfaces matching the 9 database tables
├── .env.local                   # DATABASE_URL="mysql://root:@localhost:3306/irams_db"
├── next.config.mjs
├── tailwind.config.ts
└── package.json
```

## 2. Database Connection Guidelines (`src/lib/db.ts`)
- Connect to XAMPP MySQL on `127.0.0.1` / `localhost`, port `3306`, database `irams_db`.
- Always use connection pooling (`mysql.createPool`) in development to prevent `ER_CON_COUNT_ERROR` during Next.js hot reloads.
- Always use parameterized queries (`pool.execute('SELECT ... WHERE id = ?', [id])`) to prevent SQL injection.
- Wrap multi-table writes (e.g., submitting a complaint + creating initial `complaint_progress` + creating `complaint_monitoring` SLA record) inside a MySQL transaction (`connection.beginTransaction()` -> `commit()` / `rollback()`).

## 3. UI & UX Design Standards (TailwindCSS)
- **Theme:** Clean clinical palette — primary healthcare teal/blue (`teal-600` / `sky-700`), crisp white cards (`bg-white border-slate-200`), high-contrast slate text (`text-slate-800`), and semantic status badges:
  - `Open`: `bg-amber-100 text-amber-800`
  - `Assigned to Contractor`: `bg-blue-100 text-blue-800`
  - `In Progress`: `bg-indigo-100 text-indigo-800`
  - `In Monitoring`: `bg-purple-100 text-purple-800`
  - `Completed`: `bg-emerald-100 text-emerald-800`
  - `Closed`: `bg-slate-100 text-slate-700`
  - `Overdue SLA`: `bg-red-100 text-red-700 font-semibold`
- **No Clutter:** Keep forms straightforward with clear English + Bahasa Melayu field hints (e.g., *Asset Code / No. Siri Aset*, *Department / Jabatan*, *Work Location / Lokasi Bertugas*).

## 4. Antigravity Implementation Sequence (Build Order)
1. **Step 1 — Database & Seed:** Execute `schema.sql` in XAMPP phpMyAdmin and seed default `complaint_categories` (Hardware/PC, Printer, Network/Internet, HIS Application, KKM Application, Others), sample `assets`, and 3 demo users (`USER`, `CONTRACTOR`, `IT_STAFF`).
2. **Step 2 — Auth & RBAC Middleware:** Build login/registration, session management, and route guards restricting `/users` and `/reports` to `IT_STAFF`.
3. **Step 3 — Complaint Submission (`UC-02`):** Build digital `Borang Aduan IT` with asset lookup, automatic `Reference_No` generation (e.g., `IRAMS-2026-0001`), initial `Open` progress log, and SLA initialization.
4. **Step 4 — Triage, Assignment & Escalation (`UC-03`):** Build IT Staff & Contractor assignment modal, Level 1 -> Level 2 -> Level 3 escalation flow, and automated notifications.
5. **Step 5 — Progress Tracking, Resolution & User Feedback (`UC-05`, `UC-06`):** Build status timeline, detailed resolution logging (including equipment replacement/loan unit fields), and user satisfaction/verification loop.
6. **Step 6 — Dashboard & Monthly Reports (`UC-06`, `UC-07`):** Build KPI summary cards, KIV monitoring widget, SLA alert banner, and filterable monthly reports exportable to CSV/print.