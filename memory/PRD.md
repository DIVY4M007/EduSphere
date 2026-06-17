# EduSphere ERP — Product Requirements (v1)

## Vision
A production-quality, multi-tenant white-label School ERP SaaS that replaces 20+ siloed school tools (admission, attendance, exams, fees, communication, library, transport, hostel, HR, payroll, portals, AI assistant).

## Stack (adopted, accepted by user after Java/Spring stack unsupported)
- Backend: FastAPI + Python 3.11 + Motor (async MongoDB)
- DB: MongoDB (multi-tenant via `tenant_id` field + compound indexes)
- Auth: JWT access + refresh tokens (python-jose) + bcrypt
- Frontend: React 19 + Tailwind + shadcn/ui + Framer Motion + Recharts + TanStack Query + React Hook Form + Zod
- AI: Emergent Universal LLM Key (text generation, GPT-5.4 default)
- Payments: Stripe Checkout (via `emergentintegrations.payments.stripe.checkout`)
- File storage: server filesystem in v1 (S3 path future)

## v1 Scope — Core 8 Modules
1. **Auth + RBAC + Multi-tenant** — JWT, refresh rotation, 18+ roles, tenant isolation
2. **Student Management** — admission, profile, guardian, documents, ID card, QR
3. **Staff Management** — teacher/non-teaching profile, qualifications, documents
4. **Academics** — academic year, classes, sections, subjects, class-subject-teacher mapping
5. **Attendance** — daily/period mark, bulk Excel import, reports, parent-visible
6. **Examination** — exam, exam-subject, marks entry, results, progress card (PDF)
7. **Fees** — categories, structures, invoices, Stripe online payment, receipts, outstanding
8. **Communication** — announcements with role/class targeting, notice board
+ Role-aware Dashboards (SuperAdmin / Principal / Teacher / Parent / Student)
+ AI features: chatbot, dashboard insights, question paper generator, report card summary

## Roles
SuperAdmin, SchoolOwner, Principal, VicePrincipal, Admin, Accountant, Teacher, ClassTeacher, ExamController, Receptionist, Librarian, TransportManager, HostelManager, HR, PayrollOfficer, Parent, Student, Visitor, Guest.

## Architecture
- Clean layered: routers → services → repositories → models
- DTO via Pydantic v2; UUID string IDs (no MongoDB ObjectIds in API)
- Tenant scoping enforced by dependency `get_tenant_id()` and repository base query
- Global exception handler + JSON error envelope
- Audit log on mutations by privileged roles
- API versioning under `/api/v1`
- Soft delete (`is_deleted`) + `version` field for optimistic locking on key entities

## Multi-Tenant Rules
- Every collection (except `tenants` and super-admin `users`) has `tenant_id`
- Every read/write filters by `tenant_id` derived from JWT claim — NEVER from body/query
- Super admin has access across tenants via explicit X-Tenant-Id header or path param

## Security
- bcrypt (cost 12), JWT HS256, refresh rotation, audit log, basic rate-limit-ready
- CORS controlled, file upload size & mime allowlist

## Branding (White-label)
No Emergent branding. Product name: EduSphere ERP. Dark + Light mode (persisted).

## Test Credentials
See `/app/memory/test_credentials.md`.
