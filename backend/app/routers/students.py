from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import Optional, List
from app.core.database import db
from app.core.deps import get_current_user, require_roles, get_tenant_id
from app.core.roles import Role, ADMIN_ROLES
from app.core.utils import now_iso, new_id, clean_doc
from app.core.audit import write_audit

router = APIRouter(prefix='/students', tags=['students'])

class StudentIn(BaseModel):
    admission_no: str
    first_name: str
    last_name: str
    dob: Optional[str] = None
    gender: Optional[str] = None
    blood_group: Optional[str] = None
    class_id: Optional[str] = None
    section_id: Optional[str] = None
    academic_year_id: Optional[str] = None
    roll_no: Optional[str] = None
    guardian: Optional[dict] = None
    address: Optional[dict] = None
    medical: Optional[dict] = None
    photo_url: Optional[str] = None

@router.get('')
async def list_students(user = Depends(get_current_user), tenant_id: str = Depends(get_tenant_id),
                       q: Optional[str] = None, class_id: Optional[str] = None,
                       section_id: Optional[str] = None, skip: int = 0, limit: int = 50):
    # RBAC: Student/Parent/Guest restricted
    user_roles = set(user.get('roles', []))
    if not (user_roles & {r.value for r in ADMIN_ROLES} or 'TEACHER' in user_roles or 'CLASS_TEACHER' in user_roles or 'EXAM_CONTROLLER' in user_roles or 'ACCOUNTANT' in user_roles or 'RECEPTIONIST' in user_roles):
        raise HTTPException(status_code=403, detail='Insufficient role')
    query: dict = {'tenant_id': tenant_id, 'is_deleted': {'$ne': True}}
    if class_id: query['class_id'] = class_id
    if section_id: query['section_id'] = section_id
    if q:
        query['$or'] = [
            {'first_name': {'$regex': q, '$options': 'i'}},
            {'last_name': {'$regex': q, '$options': 'i'}},
            {'admission_no': {'$regex': q, '$options': 'i'}},
        ]
    total = await db.students.count_documents(query)
    items = await db.students.find(query, {'_id': 0}).skip(skip).limit(limit).to_list(limit)
    return {'total': total, 'items': [clean_doc(i) for i in items]}

@router.post('')
async def create_student(payload: StudentIn, user = Depends(require_roles(*[r.value for r in ADMIN_ROLES])),
                        tenant_id: str = Depends(get_tenant_id)):
    if await db.students.find_one({'tenant_id': tenant_id, 'admission_no': payload.admission_no}):
        raise HTTPException(status_code=400, detail='Admission number exists')
    doc = {'id': new_id(), 'tenant_id': tenant_id, **payload.model_dump(),
           'status': 'active', 'is_deleted': False, 'version': 1,
           'qr_code': payload.admission_no,
           'created_at': now_iso(), 'updated_at': now_iso(),
           'created_by': user['id']}
    await db.students.insert_one(doc)
    await write_audit(tenant_id=tenant_id, user_id=user['id'], action='CREATE',
                      entity_type='Student', entity_id=doc['id'], after=doc)
    return clean_doc(doc)

@router.get('/{sid}')
async def get_student(sid: str, user = Depends(get_current_user), tenant_id: str = Depends(get_tenant_id)):
    user_roles = set(user.get('roles', []))
    doc = await db.students.find_one({'id': sid, 'tenant_id': tenant_id, 'is_deleted': {'$ne': True}}, {'_id': 0})
    if not doc:
        raise HTTPException(status_code=404, detail='Not found')
    # Student can only access own profile
    if 'STUDENT' in user_roles and doc.get('user_id') != user['id'] and doc.get('email') != user.get('email'):
        # for v1 allow if linked, else deny
        if not (user.get('linked_student_id') == sid):
            raise HTTPException(status_code=403, detail='Not allowed')
    return clean_doc(doc)

@router.put('/{sid}')
async def update_student(sid: str, payload: StudentIn,
                        user = Depends(require_roles(*[r.value for r in ADMIN_ROLES])),
                        tenant_id: str = Depends(get_tenant_id)):
    existing = await db.students.find_one({'id': sid, 'tenant_id': tenant_id})
    if not existing:
        raise HTTPException(status_code=404, detail='Not found')
    upd = payload.model_dump()
    upd['updated_at'] = now_iso()
    await db.students.update_one({'id': sid, 'tenant_id': tenant_id}, {'$set': upd, '$inc': {'version': 1}})
    await write_audit(tenant_id=tenant_id, user_id=user['id'], action='UPDATE',
                      entity_type='Student', entity_id=sid, before=clean_doc(existing), after=upd)
    return {'ok': True}

@router.delete('/{sid}')
async def delete_student(sid: str,
                        user = Depends(require_roles(Role.SUPER_ADMIN.value, Role.PRINCIPAL.value, Role.VICE_PRINCIPAL.value, Role.ADMIN.value)),
                        tenant_id: str = Depends(get_tenant_id)):
    existing = await db.students.find_one({'id': sid, 'tenant_id': tenant_id})
    if not existing:
        raise HTTPException(status_code=404, detail='Not found')
    await db.students.update_one({'id': sid, 'tenant_id': tenant_id}, {'$set': {'is_deleted': True, 'updated_at': now_iso()}})
    await write_audit(tenant_id=tenant_id, user_id=user['id'], action='DELETE',
                      entity_type='Student', entity_id=sid, before=clean_doc(existing))
    return {'ok': True}
