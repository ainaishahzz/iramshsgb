# Functional, Non-Functional Requirements & Business Workflows

## 1. Consolidated Use Cases (7 Core Modules)
1. **`UC-01` Manage User Information:** User registration/account creation, login authentication, profile viewing/updating (`Name`, `Department`, `Position/Grade`, `Contact Number`, `Extension Number`, `Work Location`, `Login ID`, `Account Type`).
2. **`UC-02` Submit IT Complaint:** Digital replacement for `HSgB-IT-FORM-006`. Captures complainant details, complaint date/time, problem category (Hardware/PC, Printer, Network/Internet, HIS Application, KKM Application, Other), asset code/serial number (if applicable), location, and detailed problem description. Auto-generates unique Complaint Reference Number.
3. **`UC-03` Manage IT Complaints:** Review incoming complaints, classify issue type (`Technical` vs. `Application`), assign severity level, verify contractor scope, allocate to `CONTRACTOR` or `IT_STAFF` / technical team, and escalate unresolved tickets (`Level 1` -> `Level 2` -> `Level 3`).
4. **`UC-04` Manage Asset Information:** Maintain and link ICT asset records (`Asset Type`, `Serial Number`, `Asset Code` e.g., `HSGBC...`, `Asset Location`, `Device ID`, `IP Address`, `Contract Coverage Status`).
5. **`UC-05` Manage Complaint Progress & SLA:** Track status lifecycle, log timestamped progress updates, trigger notifications on status changes, collect user confirmation/feedback, and monitor SLA deadlines with overdue alerts.
6. **`UC-06` Manage Complaint Records & Reports:** Record detailed troubleshooting actions, methods, root cause, resolution details, and equipment loan/replacement details. Retain records (7-year retention standard) and generate monthly summary reports.
7. **`UC-07` View Dashboard:** Real-time overview of `Total`, `Active`, `Open`, `In Progress`, `KIV (In Monitoring)`, `Resolved/Completed`, `Closed`, and `Overdue SLA` complaints.

## 2. Complaint Status Lifecycle & State Transitions
- `Pending / Open`: Newly submitted by Hospital Staff, awaiting triage/assignment.
- `Assigned to Contractor`: Triaged and assigned to Level 1 IT Contractor.
- `In Progress`: Active troubleshooting underway by IT Contractor or IT Staff.
- `In Monitoring (KIV)`: Temporary fix applied or awaiting parts/loan unit replacement (e.g., 30-day hardware replacement window).
- `Completed`: Technical team has resolved the issue; awaiting Hospital Staff verification.
- `Closed`: Verified as resolved by Hospital Staff and finalized by IT Staff.
- `Cancelled`: Duplicate or invalid request cancelled by IT Staff.

## 3. Severity Levels & SLA Rules
- **Technical Issues:** `Severity 1` (Critical, e.g., blackout — 30-min response/BCP), `Severity 2` (High/Medium), `Severity 3` (Low).
- **Network Issues:** Target resolution benchmark (e.g., 2 hours).
- **Hardware Replacement / Loan Unit:** 30-day repair/replacement SLA window.
- **Application Issues (HIS / KKM):** `Severity 1`, `Severity 2`, `Severity 2A`, `Severity 2B`, `Severity 3` depending on module criticality.
- **SLA Alert Logic:** Automatically flag `SLA_Status = 'Overdue'` and `Alert_Status = 'Triggered'` when `NOW() > Deadline` and status is not `Completed` or `Closed`.

## 4. Non-Functional Requirements
- **Performance:** Fast page loads and search/filtering (< 2s response).
- **Usability & Accessibility:** Simple, clean clinical interface usable by nurses, doctors, and administrative staff with varying IT literacy; consistent navigation and readable typography.
- **Security & Auditability:** Role-based route protection via Next.js Middleware, hashed passwords, SQL injection prevention, and traceable `Updated_By` / `Record_Date` audit trails on every status/resolution change.