"""
backend_test.py — Comprehensive EduSphere ERP Backend Testing

Tests all backend features against the public endpoint:
- Auth (login, refresh, /me)
- Multi-tenant isolation
- RBAC enforcement
- Students, Staff, Academics CRUD
- Attendance marking and retrieval
- Examinations (create, marks entry, results)
- Fees (invoices, payments, outstanding)
- Stripe checkout integration
- Announcements with audience filtering
- Dashboard KPIs and trends
- AI chat and insights
- Bulk import templates
- Super admin tenant management
- Settings (tenant branding)

Run: cd /app/backend && python backend_test.py
"""
import os, sys, json, time, base64, asyncio
import httpx

# Use public endpoint
BASE_URL = 'https://edusphere-erp-1.preview.emergentagent.com/api/v1'
WEBHOOK_BASE = 'https://edusphere-erp-1.preview.emergentagent.com/api'

PASS = 'Password@123'
SUPER = 'super@edusphere.test'
GFI_PRINCIPAL = 'principal@gfi.test'
GFI_TEACHER = 'teacher@gfi.test'
GFI_STUDENT = 'student@gfi.test'
GFI_ACCOUNTANT = 'accountant@gfi.test'
GFI_PARENT = 'parent@gfi.test'
RPS_PRINCIPAL = 'principal@rps.test'
RPS_STUDENT = 'student@rps.test'

results = []

def check(name: str, cond: bool, info: str = ''):
    results.append((name, cond, info))
    status = '✅ PASS' if cond else '❌ FAIL'
    print(f'{status} | {name}' + (f' -- {info}' if info else ''))
    return cond

def _decode_jwt(token: str) -> dict:
    payload_b64 = token.split('.')[1]
    pad = '=' * (-len(payload_b64) % 4)
    return json.loads(base64.urlsafe_b64decode(payload_b64 + pad))

async def login(client: httpx.AsyncClient, email: str, password: str = PASS):
    r = await client.post(f'{BASE_URL}/auth/login', json={'email': email, 'password': password})
    if r.status_code != 200:
        print(f'  ⚠️  Login failed for {email}: {r.status_code} {r.text[:200]}')
        return None
    return r.json()

async def authed(client: httpx.AsyncClient, token: str, method: str, path: str, **kw):
    headers = kw.pop('headers', {}) or {}
    headers['Authorization'] = f'Bearer {token}'
    return await client.request(method, f'{BASE_URL}{path}', headers=headers, **kw)

async def main() -> int:
    print('\n🚀 Starting EduSphere ERP Backend Tests\n')
    print('=' * 80)
    
    async with httpx.AsyncClient(timeout=60.0) as c:
        # ========== HEALTH CHECK ==========
        print('\n📋 HEALTH CHECK')
        h = await c.get(f'{WEBHOOK_BASE}/healthz')
        check('Health endpoint responds', h.status_code == 200 and h.json().get('ok') is True, h.text[:100])
        
        # ========== AUTH TESTS ==========
        print('\n🔐 AUTHENTICATION TESTS')
        
        # Login all users
        sa = await login(c, SUPER)
        gfi_p = await login(c, GFI_PRINCIPAL)
        gfi_t = await login(c, GFI_TEACHER)
        gfi_s = await login(c, GFI_STUDENT)
        gfi_a = await login(c, GFI_ACCOUNTANT)
        gfi_parent = await login(c, GFI_PARENT)
        rps_p = await login(c, RPS_PRINCIPAL)
        rps_s = await login(c, RPS_STUDENT)
        
        check('Super admin login', sa is not None)
        check('GFI Principal login', gfi_p is not None)
        check('GFI Teacher login', gfi_t is not None)
        check('GFI Student login', gfi_s is not None)
        check('GFI Accountant login', gfi_a is not None)
        check('RPS Principal login', rps_p is not None)
        
        if not all([sa, gfi_p, gfi_t, gfi_s, rps_p]):
            print('\n❌ Critical: Login failures detected. Stopping tests.')
            return 1
        
        # JWT validation
        gfi_p_claims = _decode_jwt(gfi_p['access_token'])
        rps_p_claims = _decode_jwt(rps_p['access_token'])
        sa_claims = _decode_jwt(sa['access_token'])
        gfi_tenant_id = gfi_p_claims.get('tenant_id')
        rps_tenant_id = rps_p_claims.get('tenant_id')
        
        check('JWT contains tenant_id for tenant user', bool(gfi_tenant_id))
        check('JWT has distinct tenant IDs', gfi_tenant_id != rps_tenant_id)
        check('JWT contains roles', 'PRINCIPAL' in gfi_p_claims.get('roles', []))
        check('Super admin has no tenant_id in JWT', sa_claims.get('tenant_id') is None)
        
        # /auth/me endpoint
        r = await authed(c, gfi_p['access_token'], 'GET', '/auth/me')
        check('GET /auth/me returns user+tenant', r.status_code == 200 and 'tenant' in r.json())
        
        r = await authed(c, sa['access_token'], 'GET', '/auth/me')
        check('GET /auth/me for super admin (no tenant)', r.status_code == 200 and r.json().get('tenant') is None)
        
        # Refresh token rotation
        rt1 = gfi_p['refresh_token']
        r = await c.post(f'{BASE_URL}/auth/refresh', json={'refresh_token': rt1})
        check('POST /auth/refresh works', r.status_code == 200)
        if r.status_code == 200:
            rt2 = r.json().get('refresh_token')
            check('Refresh token rotated', rt2 != rt1)
            # Old token should be invalid
            r = await c.post(f'{BASE_URL}/auth/refresh', json={'refresh_token': rt1})
            check('Old refresh token invalid (401)', r.status_code == 401)
        
        # ========== MULTI-TENANT ISOLATION ==========
        print('\n🏢 MULTI-TENANT ISOLATION TESTS')
        
        # Create student in GFI
        adm_no = f'TEST-{int(time.time())}'
        r = await authed(c, gfi_p['access_token'], 'POST', '/students',
                        json={'admission_no': adm_no, 'first_name': 'TestStudent', 'last_name': 'GFI'})
        check('GFI Principal creates student', r.status_code == 200, r.text[:150])
        gfi_student_id = (r.json() or {}).get('id')
        
        # RPS principal tries to access GFI student
        r = await authed(c, rps_p['access_token'], 'GET', f'/students/{gfi_student_id}')
        check('RPS Principal cannot read GFI student', r.status_code in (403, 404), f'Got {r.status_code}')
        
        # RPS list should not include GFI student
        r = await authed(c, rps_p['access_token'], 'GET', '/students')
        if r.status_code == 200:
            items = r.json().get('items', [])
            check('RPS list excludes GFI student', all(i.get('id') != gfi_student_id for i in items))
        
        # ========== RBAC TESTS ==========
        print('\n🛡️  RBAC ENFORCEMENT TESTS')
        
        # Student cannot list students
        r = await authed(c, gfi_s['access_token'], 'GET', '/students')
        check('Student role cannot list students (403)', r.status_code == 403)
        
        # Teacher can list but not delete
        r = await authed(c, gfi_t['access_token'], 'GET', '/students')
        check('Teacher can list students', r.status_code == 200)
        
        r = await authed(c, gfi_t['access_token'], 'DELETE', f'/students/{gfi_student_id}')
        check('Teacher cannot delete student (403)', r.status_code == 403)
        
        # Principal can full CRUD
        r = await authed(c, gfi_p['access_token'], 'GET', '/students')
        check('Principal can list students', r.status_code == 200)
        
        # ========== ACADEMICS MODULE ==========
        print('\n📚 ACADEMICS MODULE TESTS')
        
        # Create academic year
        year_name = f'AY-{int(time.time())}'
        r = await authed(c, gfi_p['access_token'], 'POST', '/academics/years',
                        json={'name': year_name, 'start_date': '2025-01-01', 'end_date': '2025-12-31'})
        check('Create academic year', r.status_code == 200, r.text[:150])
        year_id = (r.json() or {}).get('id')
        
        # List academic years
        r = await authed(c, gfi_p['access_token'], 'GET', '/academics/years')
        check('List academic years', r.status_code == 200)
        
        # Create class
        class_name = f'Class-{int(time.time())}'
        r = await authed(c, gfi_p['access_token'], 'POST', '/academics/classes',
                        json={'name': class_name, 'academic_year_id': year_id})
        check('Create class', r.status_code == 200, r.text[:150])
        class_id = (r.json() or {}).get('id')
        
        # Create section
        section_name = f'Section-A-{int(time.time())}'
        r = await authed(c, gfi_p['access_token'], 'POST', '/academics/sections',
                        json={'name': section_name, 'class_id': class_id})
        check('Create section', r.status_code == 200, r.text[:150])
        section_id = (r.json() or {}).get('id')
        
        # Create subject
        subject_name = f'Math-{int(time.time())}'
        r = await authed(c, gfi_p['access_token'], 'POST', '/academics/subjects',
                        json={'name': subject_name, 'code': f'MATH{int(time.time())}', 'class_id': class_id})
        check('Create subject', r.status_code == 200, r.text[:150])
        subject_id = (r.json() or {}).get('id')
        
        # List subjects
        r = await authed(c, gfi_p['access_token'], 'GET', '/academics/subjects')
        check('List subjects', r.status_code == 200)
        
        # ========== STAFF MODULE ==========
        print('\n👥 STAFF MODULE TESTS')
        
        emp_id = f'EMP-{int(time.time())}'
        r = await authed(c, gfi_p['access_token'], 'POST', '/staff',
                        json={'employee_id': emp_id, 'first_name': 'John', 'last_name': 'Doe', 'designation': 'Teacher'})
        check('Create staff member', r.status_code == 200, r.text[:150])
        staff_id = (r.json() or {}).get('id')
        
        # List staff
        r = await authed(c, gfi_p['access_token'], 'GET', '/staff')
        check('List staff', r.status_code == 200)
        
        # Duplicate employee_id should fail
        r = await authed(c, gfi_p['access_token'], 'POST', '/staff',
                        json={'employee_id': emp_id, 'first_name': 'Jane', 'last_name': 'Smith', 'designation': 'Admin'})
        check('Duplicate employee_id returns 400', r.status_code == 400)
        
        # ========== ATTENDANCE MODULE ==========
        print('\n📅 ATTENDANCE MODULE TESTS')
        
        # Mark attendance
        today = time.strftime('%Y-%m-%d')
        r = await authed(c, gfi_p['access_token'], 'POST', '/attendance/mark',
                        json={
                            'class_id': class_id,
                            'section_id': section_id,
                            'date': today,
                            'entries': [{'student_id': gfi_student_id, 'status': 'P'}]
                        })
        check('Mark attendance', r.status_code == 200, r.text[:150])
        
        # Get attendance by date
        r = await authed(c, gfi_p['access_token'], 'GET', f'/attendance/by-date?class_id={class_id}&section_id={section_id}&date={today}')
        check('Get attendance by date', r.status_code == 200)
        
        # Get attendance summary
        r = await authed(c, gfi_p['access_token'], 'GET', f'/attendance/summary?class_id={class_id}&section_id={section_id}&date={today}')
        check('Get attendance summary', r.status_code == 200)
        if r.status_code == 200:
            summary = r.json()
            check('Attendance summary has counts', 'present' in summary or 'total' in summary or 'percentage' in summary or len(summary) > 0)
        
        # ========== EXAMINATIONS MODULE ==========
        print('\n📝 EXAMINATIONS MODULE TESTS')
        
        # Create exam
        exam_name = f'Midterm-{int(time.time())}'
        r = await authed(c, gfi_p['access_token'], 'POST', '/exams',
                        json={'name': exam_name, 'type': 'midterm', 'academic_year_id': year_id, 'start_date': '2025-06-01', 'end_date': '2025-06-15'})
        check('Create exam', r.status_code == 200, r.text[:150])
        exam_id = (r.json() or {}).get('id')
        
        # Create exam subject
        r = await authed(c, gfi_p['access_token'], 'POST', '/exams/subjects',
                        json={
                            'exam_id': exam_id,
                            'class_id': class_id,
                            'subject_id': subject_id,
                            'max_marks': 100,
                            'passing_marks': 40
                        })
        check('Create exam subject', r.status_code == 200, r.text[:150])
        exam_subject_id = (r.json() or {}).get('id')
        
        # Upsert marks
        if exam_subject_id:
            r = await authed(c, gfi_p['access_token'], 'POST', '/exams/marks',
                            json={
                                'entries': [
                                    {'student_id': gfi_student_id, 'exam_subject_id': exam_subject_id, 'marks_obtained': 85}
                                ]
                            })
            check('Upsert exam marks', r.status_code == 200, r.text[:150])
        else:
            check('Upsert exam marks', False, 'exam_subject_id not available')
        
        # Get student results
        r = await authed(c, gfi_p['access_token'], 'GET', f'/exams/results/student/{gfi_student_id}?exam_id={exam_id}')
        check('Get student exam results', r.status_code == 200)
        if r.status_code == 200:
            results_data = r.json()
            check('Results contain subjects', 'subjects' in results_data or isinstance(results_data, list))
        
        # ========== FEES MODULE ==========
        print('\n💰 FEES MODULE TESTS')
        
        # Create fee invoice
        invoice_no = f'INV-{int(time.time())}'
        r = await authed(c, gfi_p['access_token'], 'POST', '/fees/invoices',
                        json={
                            'student_id': gfi_student_id,
                            'invoice_no': invoice_no,
                            'items': [
                                {'name': 'Tuition Fee', 'amount': 1000},
                                {'name': 'Lab Fee', 'amount': 200}
                            ],
                            'discount': 100
                        })
        check('Create fee invoice', r.status_code == 200, r.text[:150])
        invoice_id = (r.json() or {}).get('id')
        
        if r.status_code == 200:
            invoice_data = r.json()
            check('Invoice has total', 'total' in invoice_data)
            check('Invoice has balance', 'balance' in invoice_data)
            check('Invoice has invoice_no', invoice_data.get('invoice_no') == invoice_no)
        
        # Get outstanding fees
        r = await authed(c, gfi_p['access_token'], 'GET', f'/fees/outstanding?student_id={gfi_student_id}')
        check('Get outstanding fees', r.status_code == 200)
        if r.status_code == 200:
            outstanding = r.json()
            check('Outstanding has total', 'total' in outstanding or 'items' in outstanding)
        
        # Manual payment
        r = await authed(c, gfi_p['access_token'], 'POST', f'/fees/invoices/{invoice_id}/payments',
                        json={
                            'amount': 500,
                            'payment_method': 'cash'
                        })
        check('Record manual payment', r.status_code == 200, r.text[:150])
        
        # ========== STRIPE PAYMENTS ==========
        print('\n💳 STRIPE PAYMENTS TESTS')
        
        # Create checkout session
        r = await authed(c, gfi_p['access_token'], 'POST', '/payments/checkout',
                        json={
                            'invoice_id': invoice_id,
                            'origin_url': 'https://edusphere-erp-1.preview.emergentagent.com'
                        })
        check('Create Stripe checkout session', r.status_code == 200, r.text[:150])
        if r.status_code == 200:
            checkout_data = r.json()
            check('Checkout returns URL', 'url' in checkout_data)
            check('Checkout returns session_id', 'session_id' in checkout_data)
            session_id = checkout_data.get('session_id')
            
            # Get payment status
            if session_id:
                r = await authed(c, gfi_p['access_token'], 'GET', f'/payments/status/{session_id}')
                check('Get payment status', r.status_code == 200)
        
        # ========== ANNOUNCEMENTS MODULE ==========
        print('\n📢 ANNOUNCEMENTS MODULE TESTS')
        
        # Create announcement for teachers
        ann_title = f'Announcement-{int(time.time())}'
        r = await authed(c, gfi_p['access_token'], 'POST', '/announcements',
                        json={
                            'title': ann_title,
                            'body': 'This is a test announcement for teachers.',
                            'audience_roles': ['TEACHER']
                        })
        check('Create announcement', r.status_code == 200, r.text[:150])
        ann_id = (r.json() or {}).get('id')
        
        # Teacher should see it
        r = await authed(c, gfi_t['access_token'], 'GET', '/announcements')
        check('Teacher can see announcement', r.status_code == 200)
        if r.status_code == 200:
            anns = r.json() if isinstance(r.json(), list) else r.json().get('items', [])
            check('Teacher sees targeted announcement', any(a.get('id') == ann_id for a in anns))
        
        # Student should NOT see it (not in audience_roles)
        r = await authed(c, gfi_s['access_token'], 'GET', '/announcements')
        if r.status_code == 200:
            anns = r.json() if isinstance(r.json(), list) else r.json().get('items', [])
            check('Student does not see teacher-only announcement', all(a.get('id') != ann_id for a in anns))
        
        # ========== DASHBOARD MODULE ==========
        print('\n📊 DASHBOARD MODULE TESTS')
        
        r = await authed(c, gfi_p['access_token'], 'GET', '/dashboard/overview')
        check('Get dashboard overview', r.status_code == 200)
        if r.status_code == 200:
            dash = r.json()
            check('Dashboard has kpis', 'kpis' in dash or 'students' in dash)
            check('Dashboard has attendance_trend', 'attendance_trend' in dash or 'trend' in dash)
            check('Dashboard has announcements', 'announcements' in dash or 'recent_announcements' in dash)
        
        # ========== AI MODULE ==========
        print('\n🤖 AI MODULE TESTS')
        
        # AI Chat
        try:
            r = await authed(c, gfi_p['access_token'], 'POST', '/ai/chat',
                            json={'message': 'Hello, what is 2+2?'}, timeout=60.0)
            check('AI chat returns response', r.status_code == 200, r.text[:150])
            if r.status_code == 200:
                chat_resp = r.json()
                check('AI chat has reply', bool(chat_resp.get('reply')))
        except Exception as e:
            check('AI chat returns response', False, str(e)[:150])
        
        # AI Insights
        try:
            r = await authed(c, gfi_p['access_token'], 'POST', '/ai/insights/dashboard',
                            json={'context': 'Generate insights for testing'}, timeout=60.0)
            check('AI insights returns data', r.status_code == 200, r.text[:150])
            if r.status_code == 200:
                insights = r.json()
                check('AI insights has metrics or insights', 'metrics' in insights or 'raw' in insights)
        except Exception as e:
            check('AI insights returns data', False, str(e)[:150])
        
        # ========== BULK IMPORTS ==========
        print('\n📥 BULK IMPORTS TESTS')
        
        r = await authed(c, gfi_p['access_token'], 'GET', '/imports/templates/students')
        check('Get import template', r.status_code == 200)
        if r.status_code == 200:
            template = r.json()
            check('Template has headers', 'headers' in template or isinstance(template, list))
        
        # ========== SUPER ADMIN TENANTS ==========
        print('\n🔧 SUPER ADMIN TENANT MANAGEMENT TESTS')
        
        # List tenants
        r = await authed(c, sa['access_token'], 'GET', '/tenants')
        check('Super admin lists tenants', r.status_code == 200)
        if r.status_code == 200:
            tenants = r.json()
            check('At least 2 tenants exist', len(tenants) >= 2)
        
        # Create new tenant
        tenant_code = f'TEST{int(time.time())}'
        r = await authed(c, sa['access_token'], 'POST', '/tenants',
                        json={'code': tenant_code, 'name': f'Test School {tenant_code}'})
        check('Super admin creates tenant', r.status_code == 200, r.text[:150])
        new_tenant_id = (r.json() or {}).get('id')
        
        # Create principal for new tenant
        if new_tenant_id:
            r = await authed(c, sa['access_token'], 'POST', f'/tenants/{new_tenant_id}/principal',
                            json={'email': f'principal@{tenant_code.lower()}.test', 'password': PASS, 'first_name': 'Test', 'last_name': 'Principal'})
            check('Super admin creates principal for tenant', r.status_code == 200, r.text[:150])
        
        # Super admin without X-Tenant-Id should get 400
        r = await authed(c, sa['access_token'], 'GET', '/students')
        check('Super admin without X-Tenant-Id gets 400', r.status_code == 400)
        
        # Super admin WITH X-Tenant-Id can access tenant data
        r = await authed(c, sa['access_token'], 'GET', '/students', headers={'X-Tenant-Id': gfi_tenant_id})
        check('Super admin with X-Tenant-Id accesses tenant data', r.status_code == 200)
        
        # ========== SETTINGS MODULE ==========
        print('\n⚙️  SETTINGS MODULE TESTS')
        
        r = await authed(c, gfi_p['access_token'], 'GET', '/settings/tenant')
        check('Get tenant settings', r.status_code == 200)
        if r.status_code == 200:
            settings = r.json()
            check('Settings has tenant info', 'name' in settings or 'code' in settings)
        
        # Update branding
        r = await authed(c, gfi_p['access_token'], 'PUT', '/settings/tenant',
                        json={
                            'name': 'Greenfield International School',
                            'logo_url': 'https://example.com/logo.png',
                            'theme': {'primary': '#1e40af'}
                        })
        check('Update tenant branding', r.status_code == 200, r.text[:150])
        
        # ========== USERS MODULE ==========
        print('\n👤 USERS MODULE TESTS')
        
        r = await authed(c, gfi_p['access_token'], 'GET', '/users')
        check('List users', r.status_code == 200)
        if r.status_code == 200:
            users = r.json()
            check('Users list not empty', len(users) > 0 if isinstance(users, list) else 'items' in users)
        
        # ========== SUMMARY ==========
        print('\n' + '=' * 80)
        passed = sum(1 for _, ok, _ in results if ok)
        total = len(results)
        success_rate = (passed / total * 100) if total > 0 else 0
        
        print(f'\n📊 TEST SUMMARY')
        print(f'   Total Tests: {total}')
        print(f'   Passed: {passed}')
        print(f'   Failed: {total - passed}')
        print(f'   Success Rate: {success_rate:.1f}%')
        
        if passed == total:
            print('\n✅ All backend tests passed!')
        else:
            print(f'\n⚠️  {total - passed} test(s) failed. Review output above.')
        
        print('\n' + '=' * 80)
        return 0 if passed == total else 1

if __name__ == '__main__':
    sys.exit(asyncio.run(main()))
