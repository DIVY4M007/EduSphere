from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import Optional, List
from app.core.database import db
from app.core.deps import get_current_user, require_roles, get_tenant_id
from app.core.roles import Role, ADMIN_ROLES, STAFF_ROLES
from app.core.utils import now_iso, new_id, clean_doc
from app.core.audit import write_audit

router = APIRouter(prefix='/exams', tags=['exams'])

class ExamIn(BaseModel):
    academic_year_id: str
    name: str
    type: str
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    class_ids: Optional[List[str]] = None
    description: Optional[str] = None

@router.get('')
async def list_exams(user = Depends(get_current_user), tenant_id: str = Depends(get_tenant_id)):
    items = await db.exams.find({'tenant_id': tenant_id, 'is_deleted': {'$ne': True}}, {'_id': 0}).to_list(500)
    return [clean_doc(i) for i in items]

@router.post('')
async def create_exam(payload: ExamIn, user = Depends(require_roles(*[r.value for r in ADMIN_ROLES | {Role.EXAM_CONTROLLER}])), tenant_id: str = Depends(get_tenant_id)):
    doc = {'id': new_id(), 'tenant_id': tenant_id, **payload.model_dump(),
           'status': 'planned', 'is_deleted': False, 'created_at': now_iso(), 'updated_at': now_iso()}
    await db.exams.insert_one(doc)
    return clean_doc(doc)

class ExamSubjectIn(BaseModel):
    exam_id: str
    class_id: str
    subject_id: str
    max_marks: float
    passing_marks: float
    date: Optional[str] = None
    duration_minutes: Optional[int] = None

@router.get('/subjects')
async def list_exam_subjects(exam_id: str, class_id: Optional[str] = None,
                            user = Depends(get_current_user), tenant_id: str = Depends(get_tenant_id)):
    q = {'tenant_id': tenant_id, 'exam_id': exam_id, 'is_deleted': {'$ne': True}}
    if class_id: q['class_id'] = class_id
    items = await db.exam_subjects.find(q, {'_id': 0}).to_list(500)
    return [clean_doc(i) for i in items]

@router.post('/subjects')
async def create_exam_subject(payload: ExamSubjectIn,
                              user = Depends(require_roles(*[r.value for r in ADMIN_ROLES | {Role.EXAM_CONTROLLER}])),
                              tenant_id: str = Depends(get_tenant_id)):
    doc = {'id': new_id(), 'tenant_id': tenant_id, **payload.model_dump(),
           'is_deleted': False, 'created_at': now_iso(), 'updated_at': now_iso()}
    await db.exam_subjects.insert_one(doc)
    return clean_doc(doc)

class MarkEntry(BaseModel):
    student_id: str
    exam_subject_id: str
    marks_obtained: float
    grade: Optional[str] = None
    remarks: Optional[str] = None

class MarksBulkIn(BaseModel):
    entries: List[MarkEntry]

@router.post('/marks')
async def upsert_marks(payload: MarksBulkIn,
                       user = Depends(require_roles(*[r.value for r in ADMIN_ROLES | {Role.TEACHER, Role.CLASS_TEACHER, Role.EXAM_CONTROLLER}])),
                       tenant_id: str = Depends(get_tenant_id)):
    saved = 0
    for e in payload.entries:
        existing = await db.marks.find_one({'tenant_id': tenant_id, 'student_id': e.student_id, 'exam_subject_id': e.exam_subject_id})
        if existing:
            await db.marks.update_one({'id': existing['id']}, {'$set': {
                'marks_obtained': e.marks_obtained, 'grade': e.grade, 'remarks': e.remarks,
                'evaluated_by': user['id'], 'updated_at': now_iso()}})
        else:
            await db.marks.insert_one({'id': new_id(), 'tenant_id': tenant_id, **e.model_dump(),
                                       'evaluated_by': user['id'], 'is_deleted': False,
                                       'created_at': now_iso(), 'updated_at': now_iso()})
        saved += 1
    return {'ok': True, 'saved': saved}

@router.get('/marks')
async def list_marks(exam_id: Optional[str] = None, class_id: Optional[str] = None, student_id: Optional[str] = None,
                    user = Depends(get_current_user), tenant_id: str = Depends(get_tenant_id)):
    q = {'tenant_id': tenant_id, 'is_deleted': {'$ne': True}}
    if student_id: q['student_id'] = student_id
    if exam_id:
        # filter by exam_id by joining exam_subjects
        es_ids = [e['id'] async for e in db.exam_subjects.find({'tenant_id': tenant_id, 'exam_id': exam_id}, {'id': 1})]
        q['exam_subject_id'] = {'$in': es_ids}
    items = await db.marks.find(q, {'_id': 0}).to_list(2000)
    return [clean_doc(i) for i in items]

@router.get('/results/student/{student_id}')
async def student_results(student_id: str, exam_id: Optional[str] = None,
                         user = Depends(get_current_user), tenant_id: str = Depends(get_tenant_id)):
    q = {'tenant_id': tenant_id, 'student_id': student_id, 'is_deleted': {'$ne': True}}
    if exam_id:
        es_ids = [e['id'] async for e in db.exam_subjects.find({'tenant_id': tenant_id, 'exam_id': exam_id}, {'id': 1})]
        q['exam_subject_id'] = {'$in': es_ids}
    marks = await db.marks.find(q, {'_id': 0}).to_list(500)
    # join subject info
    es_map = {}
    es_ids = list({m.get('exam_subject_id') for m in marks})
    if es_ids:
        ess = await db.exam_subjects.find({'tenant_id': tenant_id, 'id': {'$in': es_ids}}, {'_id': 0}).to_list(500)
        for es in ess: es_map[es['id']] = es
    subj_ids = list({es_map[i]['subject_id'] for i in es_map})
    subjs = {s['id']: s async for s in db.subjects.find({'tenant_id': tenant_id, 'id': {'$in': subj_ids}}, {'_id': 0})} if subj_ids else {}
    out = []
    total_obt = total_max = 0.0
    for m in marks:
        es = es_map.get(m.get('exam_subject_id'), {})
        subj = subjs.get(es.get('subject_id'), {})
        out.append({
            'subject': subj.get('name', ''),
            'subject_code': subj.get('code', ''),
            'marks_obtained': m.get('marks_obtained'),
            'max_marks': es.get('max_marks'),
            'passing_marks': es.get('passing_marks'),
            'grade': m.get('grade'),
            'date': es.get('date'),
        })
        total_obt += float(m.get('marks_obtained', 0) or 0)
        total_max += float(es.get('max_marks', 0) or 0)
    pct = round((total_obt / total_max) * 100, 2) if total_max else 0
    return {'subjects': out, 'total_obtained': total_obt, 'total_max': total_max, 'percentage': pct}
