# IRAMS — IT Request and Management System (Hospital Sungai Buloh)

## 1. Project Overview
- **Project Title:** Development of IT Request and Management System (IRAMS) for Complaint Handling at Hospital Sungai Buloh (HSgB) for Year 2026
- **Organization:** Information Technology Department, Hospital Sungai Buloh (Ministry of Health Malaysia - MOH)
- **System Type:** Standalone internal web-based IT Service Management (ITSM) and complaint handling platform.
- **Core Objective:** Replace scattered manual workflows (physical *Borang Aduan IT* `HSgB-IT-FORM-006`, WhatsApp, phone calls, emails) with a centralized digital platform for complaint submission, task allocation, escalation, SLA monitoring, resolution tracking, and monthly reporting.

## 2. Active Development Tech Stack (Phase 3)
- **Framework:** Next.js 14 (App Router) with React
- **Styling:** TailwindCSS (responsive, clean clinical/healthcare UI)
- **Database:** MySQL (hosted locally via XAMPP Apache + MySQL)
- **ORM / Query Layer:** Prisma or `mysql2` (parameterized queries / prepared statements)
- **Authentication:** Role-Based Access Control (RBAC) with hashed passwords (`bcrypt`) and session management (`jose` / NextAuth / HTTP-only cookies)
- **Architecture Pattern:** Three-Tier Architecture
  1. **Presentation Layer:** React Client/Server Components + TailwindCSS
  2. **Application Layer:** Next.js 14 App Router (Server Actions & Route Handlers `/api/*`)
  3. **Database Layer:** MySQL (`irams_db` via XAMPP)

## 3. Target User Roles & Permissions (RBAC)
1. **Hospital Staff (`USER`):**
   - Submit new IT complaints and service requests online.
   - View personal submitted complaint history and real-time status.
   - Receive updates/notifications and provide post-resolution feedback/confirmation.
   - *Restriction:* Cannot edit/delete submitted complaint records or manually alter system status.
2. **IT Contractor (`CONTRACTOR` - Level 1 Support):**
   - View incoming and assigned complaints.
   - Verify contract scope (e.g., whether ICT asset is under contractor maintenance or KKM/IT Staff scope).
   - Update complaint status (`Assigned to Contractor`, `In Progress`, `In Monitoring`, `Completed`).
   - Record troubleshooting actions, methods, resolution details, and equipment loan/replacement info.
   - Escalate unresolved or complex issues to Level 2 (`IT_STAFF`).
3. **IT Department Staff (`IT_STAFF` - Level 2 Support & Admin):**
   - Full visibility across all complaints, assets, categories, and SLA metrics.
   - Categorize, prioritize, assign, or reassign complaints to IT Contractors or internal technical teams.
   - Handle Level 2 escalated complaints and record resolution details.
   - Close or cancel verified complaints (`Closed`, `Cancelled`).
   - Monitor centralized dashboard KPIs (Active, Open, In Progress, KIV, Resolved, Closed, SLA breaches) and generate monthly reports.

## 4. Strict Scope Boundaries (Do Not Implement)
- **No Image/File Uploads:** Excluded per stakeholder confirmation (Section 4.2.2.3.C) due to hospital server storage constraints. Users describe issues via structured form fields only.
- **No External MOH System Integration:** Standalone database within the hospital environment.
- **No Mobile App or AI/Predictive Models:** Strictly a responsive web application.
- **Bilingual Readiness:** Support clear English and Bahasa Melayu terminology/labels where applicable (aligned with `Borang Aduan IT` fields).