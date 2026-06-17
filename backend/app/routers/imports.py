from fastapi import APIRouter, Depends, UploadFile, File, HTTPException
from typing import Optional, List
from io import BytesIO
import openpyxl
from app.core.database import db
from app.core.deps import require_roles, get_tenant_id
from app.core.roles import Role, ADMIN_ROLES
from app.core.utils import now_iso, new_id, clean_doc
from app.core.audit import write_audit

router = APIRouter(prefix='/imports', tags=['imports'])

STUDENT_TEMPLATE_HEADERS = ['admission_no', 'first_name', 'last_name', 'gender', 'dob', 'roll_no', 'class_name', 'section_name', 'guardian_name', 'guardian_phone', 'guardian_email']

@router.get('/templates/students')
async def template_students():
    return {'headers': STUDENT_TEMPLATE_HEADERS, 'sample': ['ADM-1001', 'Aarav', 'Sharma', 'Male', '2012-04-15', '12', 'Grade 8', 'A', 'Vinod Sharma', '+91 90000 00000', 'vinod@example.com']}

@router.post('/students/preview')
async def preview_students(file: UploadFile = File(...), user = Depends(require_roles(*[r.value for r in ADMIN_ROLES])), tenant_id: str = Depends(get_tenant_id)):
    content = await file.read()
    try:
        wb = openpyxl.load_workbook(BytesIO(content), read_only=True)
        ws = wb.active
    except Exception as e:
        raise HTTPException(400, f'Cannot read excel: {e}')
    rows = list(ws.iter_rows(values_only=True))
    if not rows:
        return {'valid': [], 'errors': []}
    headers = [str(h or '').strip().lower() for h in rows[0]]
    valid, errors = [], []
    seen = set()
    for idx, row in enumerate(rows[1:], start=2):
        rec = {headers[i]: (row[i] if i < len(row) else None) for i in range(len(headers))}
        adm = (rec.get('admission_no') or '').strip() if rec.get('admission_no') else ''
        if not adm:
            errors.append({'row': idx, 'reason': 'admission_no empty', 'data': rec}); continue
        if not rec.get('first_name'):
            errors.append({'row': idx, 'reason': 'first_name empty', 'data': rec}); continue
        if adm in seen:
            errors.append({'row': idx, 'reason': 'duplicate in file', 'data': rec}); continue
        existing = await db.students.find_one({'tenant_id': tenant_id, 'admission_no': adm})
        if existing:
            errors.append({'row': idx, 'reason': 'admission_no exists in DB', 'data': rec}); continue
        seen.add(adm)
        valid.append(rec)
    return {'valid': valid, 'errors': errors, 'valid_count': len(valid), 'error_count': len(errors)}

@router.post('/students/commit')
async def commit_students(payload: dict, user = Depends(require_roles(*[r.value for r in ADMIN_ROLES])), tenant_id: str = Depends(get_tenant_id)):
    valid = payload.get('valid') or []
    inserted = 0
    for rec in valid:
        # Map class/section names to ids if available
        class_id = None; section_id = None
        if rec.get('class_name'):
            c = await db.classes.find_one({'tenant_id': tenant_id, 'name': rec['class_name']})
            if c: class_id = c['id']
        if rec.get('section_name') and class_id:
            s = await db.sections.find_one({'tenant_id': tenant_id, 'class_id': class_id, 'name': rec['section_name']})
            if s: section_id = s['id']
        doc = {
            'id': new_id(), 'tenant_id': tenant_id,
            'admission_no': rec.get('admission_no'),
            'first_name': rec.get('first_name'),
            'last_name': rec.get('last_name') or '',
            'gender': rec.get('gender'),
            'dob': str(rec.get('dob') or ''),
            'roll_no': str(rec.get('roll_no') or ''),
            'class_id': class_id, 'section_id': section_id,
            'guardian': {
                'name': rec.get('guardian_name'),
                'phone': rec.get('guardian_phone'),
                'email': rec.get('guardian_email'),
            },
            'status': 'active', 'is_deleted': False, 'version': 1,
            'qr_code': rec.get('admission_no'),
            'created_at': now_iso(), 'updated_at': now_iso(),
            'created_by': user['id'],
        }
        await db.students.insert_one(doc)
        inserted += 1
    await write_audit(tenant_id=tenant_id, user_id=user['id'], action='BULK_IMPORT', entity_type='Student', meta={'count': inserted})
    return {'inserted': inserted}
