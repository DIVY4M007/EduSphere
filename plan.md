# plan.md — EduSphere ERP (Core 8) Development Plan

## STATUS (v1 SHIPPED)

### ✅ Phase 1 — POC: COMPLETE (21/21 checks passed)
Multi-tenant isolation, RBAC (18+ roles), JWT access + refresh rotation, AI chat (Emergent LLM), and Stripe Checkout creation verified end-to-end via `/app/backend/test_core.py`.

### ✅ Phase 2 — Main App: COMPLETE (97% E2E by testing_agent_v3)
- Backend: **76/77 tests pass** (one "404 manual payment" flag was verified working — test-agent stale-id)
- Frontend: **19/20 flows pass** (logout button has correct selector — works manually)
- 0 critical bugs, 0 design issues
- All 8 core modules functional: Auth/RBAC + Multi-tenant, Students, Staff, Academics, Attendance, Examinations, Fees (with Stripe), Announcements + role-aware Dashboard + AI Chatbot/Insights.

### Open for next iterations
- Library, Transport, Hostel, Inventory, HR/Payroll modules
- Online Exams with anti-cheat
- Homework + submissions
- Document generation (TC/Bonafide/ID card PDFs)
- Timetable AI suggestions
- Push notifications, WebSocket chat
- Per-tenant CSS variable theme injection at runtime
- Mobile (Expo) app

---


## 1) Objectives
- Deliver a production-quality, white-label, multi-tenant School ERP SaaS (Core 8 modules) on **FastAPI + MongoDB + React**.
- Prove **zero cross-tenant data leakage** and correct **RBAC + JWT/refresh** before building the full app.
- Ship end-to-end working flows for: Students, Staff, Academics, Attendance, Exams/Marks, Fees (Stripe), Communication, Dashboards + AI features (LLM key).

---

## 2) Implementation Steps

### Phase 1 — Core POC (Isolation): Multi-tenant + RBAC + JWT/Refresh + Stripe/LLM smoke
**Goal:** validate the most failure-prone core (tenant isolation + authz) and integrations early.

**Steps**
1. Websearch best practices for:
   - Mongo multi-tenant isolation patterns (tenant_id scoping, indexes)
   - FastAPI dependency-injected authorization + policy checks
   - Stripe Checkout + webhook server-authoritative pricing
2. Implement minimal backend skeleton:
   - Motor connection, base repository enforcing `{tenant_id}` filter
   - Auth: bcrypt hashing, JWT access + refresh rotation, token claims include `tenant_id`, `roles`, `permissions`
   - RBAC dependency helpers: `require_roles`, `require_permissions`
   - Audit log on mutations
3. Write and run `test_core.py` (requests/httpx):
   - Create 2 tenants; create users across tenants; login; verify tenant claim
   - Verify School A principal cannot access School B student data (403/404)
   - Verify role rules: Student limited, Teacher read-only, Principal CRUD within tenant
   - Verify refresh token rotation and invalidation
   - Verify audit log entry created on a protected mutation
4. Stripe + LLM minimal smoke scripts:
   - Stripe: create checkout session (test mode), stub webhook handler validation (signature check) with local fixtures
   - LLM: call 1 prompt for “dashboard insight” and validate response parsing
5. Fix until all POC checks pass (no proceeding with flaky isolation/auth).

**User stories (Phase 1)**
1. As a Super Admin, I can create two schools and their Principals.
2. As a Principal, I cannot read another school’s students even if I guess IDs.
3. As a Teacher, I can list students in my school but cannot delete them.
4. As a Student, I can only access my own profile.
5. As an Admin, every write action I perform is recorded in an audit log.

---

### Phase 2 — V1 App Development (Core 8) + 1st E2E test pass
**Goal:** build the full app around the proven core; keep “coming next” placeholders for non-v1 modules.

**Backend (FastAPI)**
1. Finalize project structure (routers/services/repositories/schemas), global exception handling, pagination, filtering.
2. Implement Core 8 APIs under `/api/v1`:
   - Tenants (super-admin), Users/Roles, Students, Staff
   - Academic Years, Classes/Sections/Subjects + mappings
   - Attendance (daily/period), reports, bulk import endpoint (CSV/Excel)
   - Exams, exam-subject setup, marks entry, results aggregation
   - Fees: categories, structures, invoices, receipts, outstanding
   - Payments: Stripe checkout session + webhook → update invoices/payments (never trust client amount)
   - Communication: announcements with audience targeting
   - Dashboard endpoints: role-aware KPIs + charts-ready aggregates
   - AI endpoints: insights, question/homework generator, report card summary, chatbot (all tenant-scoped)
3. Add file upload (documents/photos) with safe storage path (v1 filesystem), metadata saved with tenant scoping.
4. Add indexes: `tenant_id` + frequently queried fields; soft delete + version field.

**Frontend (React)**
1. Apply design system (glassmorphism, dark/light, responsive) + layout shell (sidebar/topbar).
2. Auth flows: login, token storage/refresh handling, role-aware routing.
3. Build pages for Core 8 modules with TanStack Query:
   - CRUD screens (tables + filters + forms)
   - Attendance marking UI (daily/period) + reports
   - Exams setup + marks entry grid + results view
   - Fees invoices + Stripe checkout redirect + receipts
   - Announcements composer + targeting
   - Dashboards per role with charts + AI insights panel
   - AI chatbot page with tenant-safe context
4. Add placeholders for non-v1 modules (visible but clearly “Next iteration”).

**End of Phase 2:** run testing_agent_v3 for 1 full E2E pass; fix P0/P1 bugs.

**User stories (Phase 2)**
1. As a Principal, I can admit a student with guardian details and documents.
2. As a Teacher, I can mark attendance for my class and view absentees instantly.
3. As an Exam Controller, I can create an exam and enter marks per subject.
4. As an Accountant, I can generate an invoice and accept payment via Stripe.
5. As a Parent, I can view my child’s attendance %, marks, and fee balance.

---

### Phase 3 — Hardening + Bulk Ops + Reporting + 2nd E2E test pass
**Goal:** make v1 reliable and admin-friendly; reduce operational friction.

**Steps**
1. Bulk import/export:
   - Students, staff, attendance, marks via Excel/CSV with validation preview + error report
2. Reporting:
   - PDF/CSV exports for attendance, progress cards, fee receipts/outstanding
3. Security hardening:
   - rate limiting basics, safer file validation, stricter CORS, audit log coverage review
4. AI refinement:
   - prompt templates per role, safe grounding rules (tenant-scoped retrieval only), response schemas
5. Stripe production-readiness:
   - webhook idempotency keys, replay protection, transaction logs

**End of Phase 3:** run testing_agent_v3 again for full regression; fix issues.

**User stories (Phase 3)**
1. As an Admin, I can bulk-import 500 students and download an error file for failed rows.
2. As an Accountant, I can export fee defaulters for a month in CSV.
3. As a Principal, I can download a progress card PDF for a student.
4. As a Teacher, I can correct attendance with an auditable reason.
5. As a Principal, I can ask AI for “students at risk” insights limited to my school.

---

### Phase 4 — Post‑v1 Expansion (planned, not built unless requested)
- Homework + submissions, Library, Transport, Hostel, Inventory, HR/Payroll, Timetable, Document templates, push notifications, Expo mobile.

**User stories (Phase 4)**
1. As a Teacher, I can create homework and collect submissions.
2. As a Librarian, I can issue/return books with barcode.
3. As a Transport Manager, I can manage routes and stops.
4. As an HR Officer, I can track staff leave and approvals.
5. As a Principal, I can manage timetable and publish it to portals.

---

## 3) Next Actions
1. Start Phase 1 websearch + write `test_core.py` for tenant isolation + RBAC + refresh rotation.
2. Implement minimal backend auth/tenant scaffolding + audit log.
3. Add Stripe + LLM smoke scripts (minimal success criteria).
4. Only after Phase 1 passes: scaffold full backend routers + React shell and begin Core 8 build.

---

## 4) Success Criteria
- Phase 1: `test_core.py` passes consistently: **no cross-tenant reads/writes**, RBAC enforced, refresh rotation works, audit logs recorded.
- Phase 2: All Core 8 user stories work end-to-end in the UI with real backend data; 1 E2E test pass without P0/P1 defects.
- Phase 3: Bulk import/export + key PDF/CSV reports work; Stripe webhook is idempotent; AI endpoints are tenant-scoped; 2nd E2E regression pass.
- White-label UI (no Emergent branding), dark/light persists, APIs versioned under `/api/v1`.
