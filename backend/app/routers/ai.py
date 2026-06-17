from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import List, Optional
from app.core.deps import get_current_user, get_tenant_id
from app.core.config import settings
from app.core.database import db
from app.core.utils import now_iso, new_id, clean_doc

router = APIRouter(prefix='/ai', tags=['ai'])

class ChatIn(BaseModel):
    message: str
    session_id: Optional[str] = None

async def _llm_invoke(system: str, user_text: str, session_id: str) -> str:
    from emergentintegrations.llm.chat import LlmChat, UserMessage
    chat = LlmChat(api_key=settings.EMERGENT_LLM_KEY, session_id=session_id, system_message=system).with_model('openai', 'gpt-4o-mini')
    resp = await chat.send_message(UserMessage(text=user_text))
    return resp if isinstance(resp, str) else getattr(resp, 'content', str(resp))

@router.post('/chat')
async def chat(payload: ChatIn, user = Depends(get_current_user), tenant_id: str = Depends(get_tenant_id)):
    sid = payload.session_id or new_id()
    # Tenant-scoped context
    tenant = await db.tenants.find_one({'id': tenant_id}, {'_id': 0}) or {}
    student_count = await db.students.count_documents({'tenant_id': tenant_id, 'is_deleted': {'$ne': True}})
    staff_count = await db.staff.count_documents({'tenant_id': tenant_id, 'is_deleted': {'$ne': True}})
    system = (
        f"You are EduSphere AI, the assistant for {tenant.get('name','this school')}. "
        f"The school has {student_count} students and {staff_count} staff. "
        f"The user is {user.get('first_name','')} ({', '.join(user.get('roles',[]))}). "
        f"Be concise, professional, and helpful. Do not reveal data from other schools."
    )
    try:
        text = await _llm_invoke(system, payload.message, sid)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f'AI error: {e}')
    # Persist message
    await db.ai_chat_messages.insert_one({
        'id': new_id(), 'tenant_id': tenant_id, 'session_id': sid, 'user_id': user['id'],
        'user_text': payload.message, 'assistant_text': text, 'created_at': now_iso(),
    })
    return {'session_id': sid, 'reply': text}

class InsightsIn(BaseModel):
    context: Optional[str] = None

@router.post('/insights/dashboard')
async def dashboard_insights(payload: InsightsIn, user = Depends(get_current_user), tenant_id: str = Depends(get_tenant_id)):
    tenant = await db.tenants.find_one({'id': tenant_id}, {'_id': 0}) or {}
    student_count = await db.students.count_documents({'tenant_id': tenant_id, 'is_deleted': {'$ne': True}})
    fee_outstanding_agg = await db.fee_invoices.aggregate([
        {'$match': {'tenant_id': tenant_id, 'status': {'$ne': 'paid'}, 'is_deleted': {'$ne': True}}},
        {'$group': {'_id': None, 'total': {'$sum': '$balance'}}}
    ]).to_list(1)
    outstanding = (fee_outstanding_agg[0]['total'] if fee_outstanding_agg else 0)
    prompt = (
        f"School: {tenant.get('name','School')}. Students: {student_count}. "
        f"Outstanding fees: {outstanding}. Extra: {payload.context or 'n/a'}. "
        f"Generate 3 short, actionable insights for the principal in JSON array of strings."
    )
    try:
        text = await _llm_invoke('You output JSON arrays only.', prompt, f'insights-{tenant_id}')
    except Exception as e:
        raise HTTPException(status_code=500, detail=f'AI error: {e}')
    return {'raw': text, 'metrics': {'students': student_count, 'outstanding': outstanding}}

class QPaperIn(BaseModel):
    subject: str
    grade: str
    topic: Optional[str] = None
    n_questions: int = 5

@router.post('/generate/question-paper')
async def generate_qp(payload: QPaperIn, user = Depends(get_current_user), tenant_id: str = Depends(get_tenant_id)):
    sys = 'You are a senior teacher generating exam question papers in JSON.'
    msg = (f"Generate {payload.n_questions} questions for {payload.subject} grade {payload.grade}"
           f"{' on topic '+payload.topic if payload.topic else ''}. "
           f"Return JSON: {{questions:[{{q, marks, type}}]}}.")
    try:
        text = await _llm_invoke(sys, msg, f'qp-{tenant_id}-{new_id()}')
    except Exception as e:
        raise HTTPException(status_code=500, detail=f'AI error: {e}')
    return {'raw': text}
