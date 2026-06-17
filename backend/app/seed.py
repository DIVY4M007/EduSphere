"""Idempotent seed for v1 test data."""
import asyncio
from app.core.database import db, ensure_indexes
from app.core.security import hash_password
from app.core.utils import now_iso, new_id
from app.core.roles import Role

TENANTS = [
    {'code': 'GFI', 'name': 'Greenfield International School',
     'logo_url': '', 'theme': {'primary': '#6366f1'},
     'address': '12 Park Avenue, Bengaluru', 'phone': '+91 80 1234 5678',
     'email': 'admin@gfi.test', 'website': 'https://gfi.example'},
    {'code': 'RPS', 'name': 'Riverside Public School',
     'logo_url': '', 'theme': {'primary': '#0ea5e9'},
     'address': '88 Riverside Rd, Pune', 'phone': '+91 20 2222 3333',
     'email': 'admin@rps.test', 'website': 'https://rps.example'},
]

USERS = [
    # Global
    {'email': 'super@edusphere.test', 'tenant': None, 'roles': [Role.SUPER_ADMIN.value],
     'first_name': 'Super', 'last_name': 'Admin'},
    # GFI users
    {'email': 'principal@gfi.test', 'tenant': 'GFI', 'roles': [Role.PRINCIPAL.value],
     'first_name': 'Anita', 'last_name': 'Sharma'},
    {'email': 'teacher@gfi.test', 'tenant': 'GFI', 'roles': [Role.TEACHER.value],
     'first_name': 'Rahul', 'last_name': 'Verma'},
    {'email': 'accountant@gfi.test', 'tenant': 'GFI', 'roles': [Role.ACCOUNTANT.value],
     'first_name': 'Meera', 'last_name': 'Iyer'},
    {'email': 'parent@gfi.test', 'tenant': 'GFI', 'roles': [Role.PARENT.value],
     'first_name': 'Vinod', 'last_name': 'Kumar'},
    {'email': 'student@gfi.test', 'tenant': 'GFI', 'roles': [Role.STUDENT.value],
     'first_name': 'Aarav', 'last_name': 'Kumar'},
    # RPS users
    {'email': 'principal@rps.test', 'tenant': 'RPS', 'roles': [Role.PRINCIPAL.value],
     'first_name': 'Kiran', 'last_name': 'Patel'},
    {'email': 'student@rps.test', 'tenant': 'RPS', 'roles': [Role.STUDENT.value],
     'first_name': 'Riya', 'last_name': 'Patel'},
]

PASSWORD = 'Password@123'

async def run_seed():
    await ensure_indexes()
    code_to_id: dict[str, str] = {}
    # Tenants
    for t in TENANTS:
        existing = await db.tenants.find_one({'code': t['code']})
        if existing:
            code_to_id[t['code']] = existing['id']
            continue
        tid = new_id()
        doc = {'id': tid, **t, 'is_active': True, 'is_deleted': False,
               'created_at': now_iso(), 'updated_at': now_iso(),
               'settings': {'enable_online_payments': True, 'currency': 'INR'}}
        await db.tenants.insert_one(doc)
        code_to_id[t['code']] = tid
    # Users
    for u in USERS:
        existing = await db.users.find_one({'email': u['email']})
        if existing:
            continue
        tenant_id = code_to_id.get(u['tenant']) if u['tenant'] else None
        doc = {
            'id': new_id(),
            'tenant_id': tenant_id,
            'email': u['email'],
            'first_name': u['first_name'],
            'last_name': u['last_name'],
            'phone': '',
            'password_hash': hash_password(PASSWORD),
            'roles': u['roles'],
            'status': 'active',
            'is_deleted': False,
            'mfa_enabled': False,
            'refresh_jtis': [],
            'created_at': now_iso(),
            'updated_at': now_iso(),
        }
        await db.users.insert_one(doc)
    # Sample academic year + classes for GFI
    gfi = code_to_id.get('GFI')
    if gfi and not await db.academic_years.find_one({'tenant_id': gfi}):
        ay_id = new_id()
        await db.academic_years.insert_one({
            'id': ay_id, 'tenant_id': gfi, 'name': '2025-26',
            'start_date': '2025-04-01', 'end_date': '2026-03-31',
            'is_active': True, 'is_deleted': False,
            'created_at': now_iso(), 'updated_at': now_iso(),
        })
    return code_to_id

if __name__ == '__main__':
    asyncio.run(run_seed())
