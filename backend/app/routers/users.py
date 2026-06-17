from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import Optional, List
from app.core.database import db
from app.core.deps import get_current_user, require_roles, get_tenant_id
from app.core.roles import Role, ADMIN_ROLES
from app.core.utils import now_iso, new_id, clean_doc
from app.core.security import hash_password
from app.core.audit import write_audit

router = APIRouter(prefix='/users', tags=['users'])

class UserCreateIn(BaseModel):
    email: str
    password: str
    first_name: str
    last_name: str
    phone: Optional[str] = ''
    roles: List[str]

@router.get('')
async def list_users(user = Depends(require_roles(*[r.value for r in ADMIN_ROLES])),
                    tenant_id: str = Depends(get_tenant_id),
                    skip: int = 0, limit: int = 50, q: Optional[str] = None):
    query = {'tenant_id': tenant_id, 'is_deleted': {'$ne': True}}
    if q:
        query['$or'] = [
            {'email': {'$regex': q, '$options': 'i'}},
            {'first_name': {'$regex': q, '$options': 'i'}},
            {'last_name': {'$regex': q, '$options': 'i'}},
        ]
    total = await db.users.count_documents(query)
    items = await db.users.find(query, {'_id': 0, 'password_hash': 0, 'refresh_jtis': 0}).skip(skip).limit(limit).to_list(limit)
    return {'total': total, 'items': [clean_doc(i) for i in items]}

@router.post('')
async def create_user(payload: UserCreateIn,
                    user = Depends(require_roles(Role.SUPER_ADMIN.value, Role.SCHOOL_OWNER.value, Role.PRINCIPAL.value, Role.ADMIN.value)),
                    tenant_id: str = Depends(get_tenant_id)):
    email = payload.email.lower()
    if await db.users.find_one({'email': email}):
        raise HTTPException(400, 'Email already used')
    doc = {'id': new_id(), 'tenant_id': tenant_id, 'email': email,
           'first_name': payload.first_name, 'last_name': payload.last_name,
           'phone': payload.phone or '',
           'password_hash': hash_password(payload.password),
           'roles': payload.roles, 'status': 'active',
           'is_deleted': False, 'mfa_enabled': False, 'refresh_jtis': [],
           'created_at': now_iso(), 'updated_at': now_iso()}
    await db.users.insert_one(doc)
    await write_audit(tenant_id=tenant_id, user_id=user['id'], action='CREATE', entity_type='User', entity_id=doc['id'])
    return clean_doc({k: v for k, v in doc.items() if k != 'password_hash'})

class UserUpdateIn(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    phone: Optional[str] = None
    roles: Optional[List[str]] = None
    status: Optional[str] = None

@router.put('/{uid}')
async def update_user(uid: str, payload: UserUpdateIn,
                    user = Depends(require_roles(Role.SUPER_ADMIN.value, Role.SCHOOL_OWNER.value, Role.PRINCIPAL.value, Role.ADMIN.value)),
                    tenant_id: str = Depends(get_tenant_id)):
    upd = {k: v for k, v in payload.model_dump().items() if v is not None}
    upd['updated_at'] = now_iso()
    res = await db.users.update_one({'id': uid, 'tenant_id': tenant_id}, {'$set': upd})
    if not res.matched_count: raise HTTPException(404, 'Not found')
    return {'ok': True}

@router.delete('/{uid}')
async def delete_user(uid: str,
                    user = Depends(require_roles(Role.SUPER_ADMIN.value, Role.SCHOOL_OWNER.value, Role.PRINCIPAL.value)),
                    tenant_id: str = Depends(get_tenant_id)):
    if uid == user['id']: raise HTTPException(400, 'Cannot delete self')
    await db.users.update_one({'id': uid, 'tenant_id': tenant_id}, {'$set': {'is_deleted': True, 'status': 'disabled', 'updated_at': now_iso()}})
    return {'ok': True}
