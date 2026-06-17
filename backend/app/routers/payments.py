from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel
from typing import Optional
from app.core.deps import get_current_user, get_tenant_id
from app.core.database import db
from app.core.config import settings
from app.core.utils import now_iso, new_id, clean_doc
from app.core.audit import write_audit

router = APIRouter(prefix='/payments', tags=['payments'])

class CheckoutIn(BaseModel):
    invoice_id: str
    origin_url: str

@router.post('/checkout')
async def create_checkout(payload: CheckoutIn, request: Request,
                         user = Depends(get_current_user), tenant_id: str = Depends(get_tenant_id)):
    inv = await db.fee_invoices.find_one({'id': payload.invoice_id, 'tenant_id': tenant_id})
    if not inv:
        raise HTTPException(status_code=404, detail='Invoice not found')
    if inv.get('status') == 'paid':
        raise HTTPException(status_code=400, detail='Already paid')
    amount = float(inv.get('balance', inv.get('total', 0)))
    if amount <= 0:
        raise HTTPException(status_code=400, detail='Nothing to pay')
    try:
        from emergentintegrations.payments.stripe.checkout import StripeCheckout, CheckoutSessionRequest
    except Exception as e:
        raise HTTPException(status_code=500, detail=f'Stripe lib missing: {e}')
    host = str(request.base_url)
    webhook_url = f"{host}api/webhook/stripe"
    sc = StripeCheckout(api_key=settings.STRIPE_API_KEY, webhook_url=webhook_url)
    success = f"{payload.origin_url}/fees/pay/success?session_id={{CHECKOUT_SESSION_ID}}"
    cancel = f"{payload.origin_url}/fees"
    req = CheckoutSessionRequest(amount=amount, currency='usd', success_url=success, cancel_url=cancel,
                                 metadata={'invoice_id': payload.invoice_id, 'tenant_id': tenant_id, 'user_id': user['id']})
    session = await sc.create_checkout_session(req)
    tx = {
        'id': new_id(), 'tenant_id': tenant_id, 'session_id': session.session_id,
        'invoice_id': payload.invoice_id, 'user_id': user['id'],
        'amount': amount, 'currency': 'usd',
        'status': 'open', 'payment_status': 'pending',
        'metadata': {'invoice_id': payload.invoice_id, 'tenant_id': tenant_id},
        'created_at': now_iso(), 'updated_at': now_iso(),
    }
    await db.payment_transactions.insert_one(tx)
    await write_audit(tenant_id=tenant_id, user_id=user['id'], action='CREATE_CHECKOUT',
                      entity_type='Payment', entity_id=session.session_id, after={'amount': amount})
    return {'url': session.url, 'session_id': session.session_id}

@router.get('/status/{session_id}')
async def checkout_status(session_id: str, request: Request,
                         user = Depends(get_current_user), tenant_id: str = Depends(get_tenant_id)):
    tx = await db.payment_transactions.find_one({'session_id': session_id, 'tenant_id': tenant_id})
    if not tx:
        raise HTTPException(status_code=404, detail='Session not found')
    # idempotent: if already paid, return
    if tx.get('payment_status') == 'paid':
        return {'status': tx['status'], 'payment_status': tx['payment_status']}
    try:
        from emergentintegrations.payments.stripe.checkout import StripeCheckout
    except Exception as e:
        raise HTTPException(status_code=500, detail=f'Stripe lib missing: {e}')
    host = str(request.base_url)
    sc = StripeCheckout(api_key=settings.STRIPE_API_KEY, webhook_url=f"{host}api/webhook/stripe")
    cs = await sc.get_checkout_status(session_id)
    upd = {'status': cs.status, 'payment_status': cs.payment_status, 'updated_at': now_iso()}
    await db.payment_transactions.update_one({'session_id': session_id, 'tenant_id': tenant_id}, {'$set': upd})
    if cs.payment_status == 'paid' and tx.get('invoice_id'):
        inv = await db.fee_invoices.find_one({'id': tx['invoice_id'], 'tenant_id': tenant_id})
        if inv and inv.get('status') != 'paid':
            paid_total = float(inv.get('paid', 0)) + float(cs.amount_total or 0) / 100.0
            new_balance = max(0.0, float(inv.get('total', 0)) - paid_total)
            status = 'paid' if new_balance <= 0 else 'partial'
            payments = inv.get('payments', [])
            payments.append({'method': 'stripe', 'amount': float(cs.amount_total or 0) / 100.0,
                            'session_id': session_id, 'paid_at': now_iso()})
            await db.fee_invoices.update_one({'id': inv['id']}, {'$set': {
                'paid': paid_total, 'balance': new_balance, 'status': status,
                'payments': payments, 'updated_at': now_iso()}})
    return {'status': cs.status, 'payment_status': cs.payment_status}
