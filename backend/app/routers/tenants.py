from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import Optional, List
from app.core.database import db
from app.core.deps import require_roles, get_current_user
from app.core.roles import Role
from app.core.utils import now_iso, new_id, clean_doc
from app.core.security import hash_password
from app.core.audit import write_audit

router = APIRouter(prefix='/tenants', tags=['tenants'])

class TenantIn(BaseModel):
    code: str
    name: str
    logo_url: Optional[str] = ''
    address: Optional[str] = ''
    phone: Optional[str] = ''
    email: Optional[str] = ''
    website: Optional[str] = ''
    theme: Optional[dict] = None
    settings: Optional[dict] = None

class PrincipalIn(BaseModel):
    email: str
    password: str
    first_name: str
    last_name: str

@router.get('')
async def list_tenants(user = Depends(require_roles(Role.SUPER_ADMIN.value))):
    items = await db.tenants.find({'is_deleted': {'$ne': True}}, {'_id': 0}).to_list(500)
    return [clean_doc(i) for i in items]

@router.post('')
async def create_tenant(payload: TenantIn, user = Depends(require_roles(Role.SUPER_ADMIN.value))):
    existing = await db.tenants.find_one({'code': payload.code})
    if existing:
        raise HTTPException(status_code=400, detail='Tenant code already exists')
    doc = {'id': new_id(), **payload.model_dump(), 'is_active': True, 'is_deleted': False,
           'created_at': now_iso(), 'updated_at': now_iso()}
    if not doc.get('theme'):
        doc['theme'] = {'primary': '#6366f1'}
    if not doc.get('settings'):
        doc['settings'] = {'enable_online_payments': True, 'currency': 'INR'}
    await db.tenants.insert_one(doc)
    await write_audit(tenant_id=doc['id'], user_id=user['id'], action='CREATE',
                      entity_type='Tenant', entity_id=doc['id'], after=doc)
    return clean_doc(doc)

@router.post('/{tenant_id}/principal')
async def create_principal(tenant_id: str, payload: PrincipalIn,
                          user = Depends(require_roles(Role.SUPER_ADMIN.value))):
    tenant = await db.tenants.find_one({'id': tenant_id})
    if not tenant:
        raise HTTPException(status_code=404, detail='Tenant not found')
    email = payload.email.lower()
    if await db.users.find_one({'email': email}):
        raise HTTPException(status_code=400, detail='Email already used')
    doc = {
        'id': new_id(), 'tenant_id': tenant_id, 'email': email,
        'first_name': payload.first_name, 'last_name': payload.last_name,
        'password_hash': hash_password(payload.password),
        'roles': [Role.PRINCIPAL.value], 'status': 'active',
        'is_deleted': False, 'mfa_enabled': False, 'refresh_jtis': [],
        'created_at': now_iso(), 'updated_at': now_iso(),
    }
    await db.users.insert_one(doc)
    await write_audit(tenant_id=tenant_id, user_id=user['id'], action='CREATE',
                      entity_type='User', entity_id=doc['id'])
    return clean_doc({k: v for k, v in doc.items() if k != 'password_hash'})
