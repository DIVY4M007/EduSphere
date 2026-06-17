from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import Optional, List
from app.core.database import db
from app.core.deps import get_current_user, require_roles, get_tenant_id
from app.core.roles import Role, ADMIN_ROLES, STAFF_ROLES
from app.core.utils import now_iso, new_id, clean_doc
from app.core.audit import write_audit

router = APIRouter(prefix='/staff', tags=['staff'])

class StaffIn(BaseModel):
    employee_id: str
    first_name: str
    last_name: str
    email: Optional[str] = None
    phone: Optional[str] = None
    designation: Optional[str] = None
    department: Optional[str] = None
    dob: Optional[str] = None
    gender: Optional[str] = None
    qualifications: Optional[List[dict]] = None
    experience: Optional[List[dict]] = None
    salary: Optional[dict] = None
    documents: Optional[List[dict]] = None
    join_date: Optional[str] = None
    photo_url: Optional[str] = None

@router.get('')
async def list_staff(user = Depends(require_roles(*[r.value for r in ADMIN_ROLES | {Role.HR, Role.PAYROLL_OFFICER}])),
                    tenant_id: str = Depends(get_tenant_id),
                    q: Optional[str] = None, skip: int = 0, limit: int = 50):
    query: dict = {'tenant_id': tenant_id, 'is_deleted': {'$ne': True}}
    if q:
        query['$or'] = [
            {'first_name': {'$regex': q, '$options': 'i'}},
            {'last_name': {'$regex': q, '$options': 'i'}},
            {'employee_id': {'$regex': q, '$options': 'i'}},
            {'designation': {'$regex': q, '$options': 'i'}},
        ]
    total = await db.staff.count_documents(query)
    items = await db.staff.find(query, {'_id': 0}).skip(skip).limit(limit).to_list(limit)
    return {'total': total, 'items': [clean_doc(i) for i in items]}

@router.post('')
async def create_staff(payload: StaffIn, user = Depends(require_roles(*[r.value for r in ADMIN_ROLES | {Role.HR}])), tenant_id: str = Depends(get_tenant_id)):
    if await db.staff.find_one({'tenant_id': tenant_id, 'employee_id': payload.employee_id}):
        raise HTTPException(400, 'Employee ID exists')
    doc = {'id': new_id(), 'tenant_id': tenant_id, **payload.model_dump(),
           'status': 'active', 'is_deleted': False, 'version': 1,
           'created_at': now_iso(), 'updated_at': now_iso(), 'created_by': user['id']}
    await db.staff.insert_one(doc)
    await write_audit(tenant_id=tenant_id, user_id=user['id'], action='CREATE', entity_type='Staff', entity_id=doc['id'])
    return clean_doc(doc)

@router.get('/{sid}')
async def get_staff(sid: str, user = Depends(require_roles(*[r.value for r in ADMIN_ROLES | {Role.HR, Role.PAYROLL_OFFICER}])), tenant_id: str = Depends(get_tenant_id)):
    doc = await db.staff.find_one({'id': sid, 'tenant_id': tenant_id, 'is_deleted': {'$ne': True}}, {'_id': 0})
    if not doc: raise HTTPException(404, 'Not found')
    return clean_doc(doc)

@router.put('/{sid}')
async def update_staff(sid: str, payload: StaffIn,
                       user = Depends(require_roles(*[r.value for r in ADMIN_ROLES | {Role.HR}])),
                       tenant_id: str = Depends(get_tenant_id)):
    existing = await db.staff.find_one({'id': sid, 'tenant_id': tenant_id})
    if not existing: raise HTTPException(404, 'Not found')
    upd = payload.model_dump(); upd['updated_at'] = now_iso()
    await db.staff.update_one({'id': sid, 'tenant_id': tenant_id}, {'$set': upd, '$inc': {'version': 1}})
    return {'ok': True}

@router.delete('/{sid}')
async def delete_staff(sid: str, user = Depends(require_roles(Role.SUPER_ADMIN.value, Role.PRINCIPAL.value, Role.ADMIN.value, Role.HR.value)),
                      tenant_id: str = Depends(get_tenant_id)):
    await db.staff.update_one({'id': sid, 'tenant_id': tenant_id}, {'$set': {'is_deleted': True, 'updated_at': now_iso()}})
    return {'ok': True}
