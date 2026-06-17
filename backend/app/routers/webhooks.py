from fastapi import APIRouter, Request, HTTPException
from app.core.config import settings
from app.core.database import db
from app.core.utils import now_iso

router = APIRouter(tags=['webhooks'])

@router.post('/webhook/stripe')
async def stripe_webhook(request: Request):
    body = await request.body()
    sig = request.headers.get('Stripe-Signature', '')
    try:
        from emergentintegrations.payments.stripe.checkout import StripeCheckout
        host = str(request.base_url)
        sc = StripeCheckout(api_key=settings.STRIPE_API_KEY, webhook_url=f"{host}api/webhook/stripe")
        evt = await sc.handle_webhook(body, sig)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f'Webhook error: {e}')
    tx = await db.payment_transactions.find_one({'session_id': evt.session_id})
    if not tx:
        return {'ok': True, 'note': 'no tx'}
    if tx.get('payment_status') == 'paid':
        return {'ok': True, 'idempotent': True}
    await db.payment_transactions.update_one({'session_id': evt.session_id},
        {'$set': {'payment_status': evt.payment_status, 'updated_at': now_iso(),
                  'last_event': evt.event_type}})
    if evt.payment_status == 'paid' and tx.get('invoice_id'):
        inv = await db.fee_invoices.find_one({'id': tx['invoice_id']})
        if inv and inv.get('status') != 'paid':
            paid_total = float(inv.get('paid', 0)) + float(tx.get('amount', 0))
            new_balance = max(0.0, float(inv.get('total', 0)) - paid_total)
            status = 'paid' if new_balance <= 0 else 'partial'
            payments = inv.get('payments', [])
            payments.append({'method': 'stripe', 'amount': float(tx.get('amount', 0)),
                            'session_id': evt.session_id, 'paid_at': now_iso()})
            await db.fee_invoices.update_one({'id': inv['id']}, {'$set': {
                'paid': paid_total, 'balance': new_balance, 'status': status,
                'payments': payments, 'updated_at': now_iso()}})
    return {'ok': True}
