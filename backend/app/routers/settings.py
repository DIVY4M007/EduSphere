from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import Optional
from app.core.database import db
from app.core.deps import get_current_user, require_roles, get_tenant_id
from app.core.roles import Role, ADMIN_ROLES
from app.core.utils import now_iso, clean_doc
from app.core.audit import write_audit

router = APIRouter(prefix='/settings', tags=['settings'])

class BrandingIn(BaseModel):
    name: Optional[str] = None
    logo_url: Optional[str] = None
    theme: Optional[dict] = None
    address: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    website: Optional[str] = None
    settings: Optional[dict] = None

@router.get('/tenant')
async def get_tenant(user = Depends(get_current_user), tenant_id: str = Depends(get_tenant_id)):
    t = await db.tenants.find_one({'id': tenant_id}, {'_id': 0})
    if not t: raise HTTPException(404, 'Tenant not found')
    return clean_doc(t)

@router.put('/tenant')
async def update_branding(payload: BrandingIn,
                          user = Depends(require_roles(Role.SUPER_ADMIN.value, Role.SCHOOL_OWNER.value, Role.PRINCIPAL.value, Role.ADMIN.value)),
                          tenant_id: str = Depends(get_tenant_id)):
    upd = {k: v for k, v in payload.model_dump().items() if v is not None}
    upd['updated_at'] = now_iso()
    await db.tenants.update_one({'id': tenant_id}, {'$set': upd})
    await write_audit(tenant_id=tenant_id, user_id=user['id'], action='UPDATE_BRANDING', entity_type='Tenant', entity_id=tenant_id, after=upd)
    t = await db.tenants.find_one({'id': tenant_id}, {'_id': 0})
    return clean_doc(t)
