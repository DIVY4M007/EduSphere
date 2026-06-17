from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import Optional, List
from app.core.database import db
from app.core.deps import get_current_user, require_roles, get_tenant_id
from app.core.roles import Role, ADMIN_ROLES
from app.core.utils import now_iso, new_id, clean_doc
from app.core.audit import write_audit

router = APIRouter(prefix='/fees', tags=['fees'])

class FeeCategoryIn(BaseModel):
    name: str
    amount: float
    frequency: str  # monthly, quarterly, annual, one-time
    applicable_classes: Optional[List[str]] = None
    description: Optional[str] = None

@router.get('/categories')
async def list_categories(user = Depends(get_current_user), tenant_id: str = Depends(get_tenant_id)):
    items = await db.fee_categories.find({'tenant_id': tenant_id, 'is_deleted': {'$ne': True}}, {'_id': 0}).to_list(500)
    return [clean_doc(i) for i in items]

@router.post('/categories')
async def create_category(payload: FeeCategoryIn, user = Depends(require_roles(*[r.value for r in ADMIN_ROLES | {Role.ACCOUNTANT}])), tenant_id: str = Depends(get_tenant_id)):
    doc = {'id': new_id(), 'tenant_id': tenant_id, **payload.model_dump(),
           'is_deleted': False, 'created_at': now_iso(), 'updated_at': now_iso()}
    await db.fee_categories.insert_one(doc)
    return clean_doc(doc)

class InvoiceItem(BaseModel):
    name: str
    amount: float
    category_id: Optional[str] = None

class InvoiceIn(BaseModel):
    student_id: str
    items: List[InvoiceItem]
    discount: Optional[float] = 0
    due_date: Optional[str] = None
    notes: Optional[str] = None

def _next_receipt_no():
    import time
    return f'RCPT-{int(time.time())}'

@router.get('/invoices')
async def list_invoices(student_id: Optional[str] = None, status: Optional[str] = None,
                        user = Depends(get_current_user), tenant_id: str = Depends(get_tenant_id),
                        skip: int = 0, limit: int = 50):
    q = {'tenant_id': tenant_id, 'is_deleted': {'$ne': True}}
    if student_id: q['student_id'] = student_id
    if status: q['status'] = status
    total = await db.fee_invoices.count_documents(q)
    items = await db.fee_invoices.find(q, {'_id': 0}).skip(skip).limit(limit).sort('created_at', -1).to_list(limit)
    return {'total': total, 'items': [clean_doc(i) for i in items]}

@router.post('/invoices')
async def create_invoice(payload: InvoiceIn, user = Depends(require_roles(*[r.value for r in ADMIN_ROLES | {Role.ACCOUNTANT}])), tenant_id: str = Depends(get_tenant_id)):
    student = await db.students.find_one({'id': payload.student_id, 'tenant_id': tenant_id})
    if not student: raise HTTPException(404, 'Student not found')
    items = [i.model_dump() for i in payload.items]
    sub_total = sum(i['amount'] for i in items)
    discount = float(payload.discount or 0)
    total = max(0.0, sub_total - discount)
    inv = {
        'id': new_id(), 'tenant_id': tenant_id, 'student_id': payload.student_id,
        'student_name': f"{student.get('first_name','')} {student.get('last_name','')}".strip(),
        'admission_no': student.get('admission_no'),
        'invoice_no': _next_receipt_no().replace('RCPT', 'INV'),
        'items': items, 'sub_total': sub_total, 'discount': discount,
        'total': total, 'paid': 0.0, 'balance': total,
        'status': 'unpaid' if total > 0 else 'paid',
        'due_date': payload.due_date, 'notes': payload.notes,
        'payments': [],
        'is_deleted': False, 'created_at': now_iso(), 'updated_at': now_iso(),
        'created_by': user['id'],
    }
    await db.fee_invoices.insert_one(inv)
    await write_audit(tenant_id=tenant_id, user_id=user['id'], action='CREATE', entity_type='Invoice', entity_id=inv['id'])
    return clean_doc(inv)

@router.get('/invoices/{iid}')
async def get_invoice(iid: str, user = Depends(get_current_user), tenant_id: str = Depends(get_tenant_id)):
    inv = await db.fee_invoices.find_one({'id': iid, 'tenant_id': tenant_id, 'is_deleted': {'$ne': True}}, {'_id': 0})
    if not inv: raise HTTPException(404, 'Not found')
    return clean_doc(inv)

class ManualPaymentIn(BaseModel):
    amount: float
    method: str  # cash, bank, upi, cheque
    reference: Optional[str] = None

@router.post('/invoices/{iid}/payments/manual')
async def record_manual_payment(iid: str, payload: ManualPaymentIn,
                                user = Depends(require_roles(*[r.value for r in ADMIN_ROLES | {Role.ACCOUNTANT}])),
                                tenant_id: str = Depends(get_tenant_id)):
    inv = await db.fee_invoices.find_one({'id': iid, 'tenant_id': tenant_id})
    if not inv: raise HTTPException(404, 'Not found')
    new_paid = float(inv.get('paid', 0)) + float(payload.amount)
    new_balance = max(0.0, float(inv.get('total', 0)) - new_paid)
    status = 'paid' if new_balance <= 0 else ('partial' if new_paid > 0 else 'unpaid')
    payments = inv.get('payments', [])
    payments.append({'method': payload.method, 'amount': float(payload.amount),
                     'reference': payload.reference, 'paid_at': now_iso(),
                     'receipt_no': _next_receipt_no(), 'recorded_by': user['id']})
    await db.fee_invoices.update_one({'id': iid}, {'$set': {'paid': new_paid, 'balance': new_balance,
                                                            'status': status, 'payments': payments,
                                                            'updated_at': now_iso()}})
    return {'ok': True}

@router.get('/outstanding')
async def outstanding(user = Depends(require_roles(*[r.value for r in ADMIN_ROLES | {Role.ACCOUNTANT}])), tenant_id: str = Depends(get_tenant_id)):
    rows = await db.fee_invoices.find({'tenant_id': tenant_id, 'status': {'$ne': 'paid'}, 'is_deleted': {'$ne': True}}, {'_id': 0}).to_list(2000)
    total = sum(float(r.get('balance', 0)) for r in rows)
    return {'count': len(rows), 'total': total, 'items': [clean_doc(r) for r in rows]}
