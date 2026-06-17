from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import Optional, List
from datetime import date
from app.core.database import db
from app.core.deps import get_current_user, require_roles, get_tenant_id
from app.core.roles import Role, STAFF_ROLES, ADMIN_ROLES
from app.core.utils import now_iso, new_id, clean_doc
from app.core.audit import write_audit

router = APIRouter(prefix='/attendance', tags=['attendance'])

class AttendanceEntry(BaseModel):
    student_id: str
    status: str  # P, A, L
    remarks: Optional[str] = None

class MarkIn(BaseModel):
    date: str  # YYYY-MM-DD
    class_id: str
    section_id: Optional[str] = None
    period: Optional[str] = None  # null = daily
    entries: List[AttendanceEntry]

@router.post('/mark')
async def mark_attendance(payload: MarkIn,
                         user = Depends(require_roles(*[r.value for r in (STAFF_ROLES)])),
                         tenant_id: str = Depends(get_tenant_id)):
    key = {'tenant_id': tenant_id, 'date': payload.date, 'class_id': payload.class_id,
           'section_id': payload.section_id, 'period': payload.period}
    existing = await db.attendance_records.find_one(key)
    entries_doc = [e.model_dump() for e in payload.entries]
    if existing:
        await db.attendance_records.update_one({'id': existing['id']}, {'$set': {
            'entries': entries_doc, 'marked_by': user['id'], 'updated_at': now_iso()}})
        rec_id = existing['id']
    else:
        rec_id = new_id()
        doc = {'id': rec_id, **key, 'entries': entries_doc, 'marked_by': user['id'],
               'marked_at': now_iso(), 'created_at': now_iso(), 'updated_at': now_iso(),
               'is_deleted': False}
        await db.attendance_records.insert_one(doc)
    await write_audit(tenant_id=tenant_id, user_id=user['id'], action='MARK_ATTENDANCE',
                      entity_type='Attendance', entity_id=rec_id,
                      meta={'date': payload.date, 'class_id': payload.class_id, 'count': len(payload.entries)})
    return {'ok': True, 'id': rec_id}

@router.get('/by-date')
async def get_by_date(date: str, class_id: str, section_id: Optional[str] = None, period: Optional[str] = None,
                    user = Depends(get_current_user), tenant_id: str = Depends(get_tenant_id)):
    q = {'tenant_id': tenant_id, 'date': date, 'class_id': class_id, 'period': period}
    if section_id: q['section_id'] = section_id
    rec = await db.attendance_records.find_one(q, {'_id': 0})
    return clean_doc(rec) if rec else {'entries': []}

@router.get('/summary')
async def summary(user = Depends(get_current_user), tenant_id: str = Depends(get_tenant_id),
                 class_id: Optional[str] = None, days: int = 30):
    pipeline: List[dict] = [{'$match': {'tenant_id': tenant_id}}]
    if class_id:
        pipeline[0]['$match']['class_id'] = class_id
    pipeline += [
        {'$unwind': '$entries'},
        {'$group': {'_id': '$entries.status', 'count': {'$sum': 1}}},
    ]
    counts = await db.attendance_records.aggregate(pipeline).to_list(10)
    out = {c['_id']: c['count'] for c in counts}
    total = sum(out.values()) or 1
    return {'counts': out, 'percentage': round((out.get('P', 0) / total) * 100, 1)}

@router.get('/student/{student_id}')
async def student_attendance(student_id: str, user = Depends(get_current_user), tenant_id: str = Depends(get_tenant_id)):
    # collect entries for this student across all records
    rows = await db.attendance_records.find({'tenant_id': tenant_id, 'entries.student_id': student_id}, {'_id': 0}).to_list(2000)
    out = []
    for r in rows:
        for e in r.get('entries', []):
            if e.get('student_id') == student_id:
                out.append({'date': r.get('date'), 'status': e.get('status'), 'period': r.get('period')})
    p = sum(1 for r in out if r['status'] == 'P')
    return {'records': out, 'present_count': p, 'total': len(out),
            'percentage': round((p / len(out) * 100), 1) if out else 0}
