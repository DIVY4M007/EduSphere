from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import Optional, List
from app.core.database import db
from app.core.deps import get_current_user, require_roles, get_tenant_id
from app.core.roles import Role, ADMIN_ROLES
from app.core.utils import now_iso, new_id, clean_doc
from app.core.audit import write_audit

router = APIRouter(prefix='/academics', tags=['academics'])

# ---------- Academic Years ----------
class AcademicYearIn(BaseModel):
    name: str
    start_date: str
    end_date: str
    is_active: Optional[bool] = False

@router.get('/years')
async def list_years(user = Depends(get_current_user), tenant_id: str = Depends(get_tenant_id)):
    items = await db.academic_years.find({'tenant_id': tenant_id, 'is_deleted': {'$ne': True}}, {'_id': 0}).sort('start_date', -1).to_list(200)
    return [clean_doc(i) for i in items]

@router.post('/years')
async def create_year(payload: AcademicYearIn, user = Depends(require_roles(*[r.value for r in ADMIN_ROLES])), tenant_id: str = Depends(get_tenant_id)):
    if payload.is_active:
        await db.academic_years.update_many({'tenant_id': tenant_id}, {'$set': {'is_active': False}})
    doc = {'id': new_id(), 'tenant_id': tenant_id, **payload.model_dump(),
           'is_deleted': False, 'created_at': now_iso(), 'updated_at': now_iso()}
    await db.academic_years.insert_one(doc)
    await write_audit(tenant_id=tenant_id, user_id=user['id'], action='CREATE', entity_type='AcademicYear', entity_id=doc['id'], after=doc)
    return clean_doc(doc)

@router.put('/years/{yid}/activate')
async def activate_year(yid: str, user = Depends(require_roles(*[r.value for r in ADMIN_ROLES])), tenant_id: str = Depends(get_tenant_id)):
    await db.academic_years.update_many({'tenant_id': tenant_id}, {'$set': {'is_active': False}})
    res = await db.academic_years.update_one({'id': yid, 'tenant_id': tenant_id}, {'$set': {'is_active': True, 'updated_at': now_iso()}})
    if not res.matched_count: raise HTTPException(404, 'Not found')
    return {'ok': True}

# ---------- Classes ----------
class ClassIn(BaseModel):
    academic_year_id: str
    name: str
    order: Optional[int] = 0

@router.get('/classes')
async def list_classes(user = Depends(get_current_user), tenant_id: str = Depends(get_tenant_id), academic_year_id: Optional[str] = None):
    q = {'tenant_id': tenant_id, 'is_deleted': {'$ne': True}}
    if academic_year_id: q['academic_year_id'] = academic_year_id
    items = await db.classes.find(q, {'_id': 0}).sort('order', 1).to_list(500)
    return [clean_doc(i) for i in items]

@router.post('/classes')
async def create_class(payload: ClassIn, user = Depends(require_roles(*[r.value for r in ADMIN_ROLES])), tenant_id: str = Depends(get_tenant_id)):
    doc = {'id': new_id(), 'tenant_id': tenant_id, **payload.model_dump(),
           'is_deleted': False, 'created_at': now_iso(), 'updated_at': now_iso()}
    await db.classes.insert_one(doc)
    return clean_doc(doc)

@router.delete('/classes/{cid}')
async def delete_class(cid: str, user = Depends(require_roles(*[r.value for r in ADMIN_ROLES])), tenant_id: str = Depends(get_tenant_id)):
    await db.classes.update_one({'id': cid, 'tenant_id': tenant_id}, {'$set': {'is_deleted': True, 'updated_at': now_iso()}})
    return {'ok': True}

# ---------- Sections ----------
class SectionIn(BaseModel):
    class_id: str
    name: str
    class_teacher_id: Optional[str] = None
    capacity: Optional[int] = 40

@router.get('/sections')
async def list_sections(user = Depends(get_current_user), tenant_id: str = Depends(get_tenant_id), class_id: Optional[str] = None):
    q = {'tenant_id': tenant_id, 'is_deleted': {'$ne': True}}
    if class_id: q['class_id'] = class_id
    items = await db.sections.find(q, {'_id': 0}).to_list(500)
    return [clean_doc(i) for i in items]

@router.post('/sections')
async def create_section(payload: SectionIn, user = Depends(require_roles(*[r.value for r in ADMIN_ROLES])), tenant_id: str = Depends(get_tenant_id)):
    doc = {'id': new_id(), 'tenant_id': tenant_id, **payload.model_dump(),
           'is_deleted': False, 'created_at': now_iso(), 'updated_at': now_iso()}
    await db.sections.insert_one(doc)
    return clean_doc(doc)

@router.delete('/sections/{sid}')
async def delete_section(sid: str, user = Depends(require_roles(*[r.value for r in ADMIN_ROLES])), tenant_id: str = Depends(get_tenant_id)):
    await db.sections.update_one({'id': sid, 'tenant_id': tenant_id}, {'$set': {'is_deleted': True}})
    return {'ok': True}

# ---------- Subjects ----------
class SubjectIn(BaseModel):
    name: str
    code: Optional[str] = None
    type: Optional[str] = 'core'

@router.get('/subjects')
async def list_subjects(user = Depends(get_current_user), tenant_id: str = Depends(get_tenant_id)):
    items = await db.subjects.find({'tenant_id': tenant_id, 'is_deleted': {'$ne': True}}, {'_id': 0}).to_list(500)
    return [clean_doc(i) for i in items]

@router.post('/subjects')
async def create_subject(payload: SubjectIn, user = Depends(require_roles(*[r.value for r in ADMIN_ROLES])), tenant_id: str = Depends(get_tenant_id)):
    doc = {'id': new_id(), 'tenant_id': tenant_id, **payload.model_dump(),
           'is_deleted': False, 'created_at': now_iso(), 'updated_at': now_iso()}
    await db.subjects.insert_one(doc)
    return clean_doc(doc)

@router.delete('/subjects/{sid}')
async def delete_subject(sid: str, user = Depends(require_roles(*[r.value for r in ADMIN_ROLES])), tenant_id: str = Depends(get_tenant_id)):
    await db.subjects.update_one({'id': sid, 'tenant_id': tenant_id}, {'$set': {'is_deleted': True}})
    return {'ok': True}
