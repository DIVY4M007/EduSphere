from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import Optional, List
from app.core.database import db
from app.core.deps import get_current_user, require_roles, get_tenant_id
from app.core.roles import Role, ADMIN_ROLES, STAFF_ROLES
from app.core.utils import now_iso, new_id, clean_doc

router = APIRouter(prefix='/announcements', tags=['announcements'])

class AnnouncementIn(BaseModel):
    title: str
    body: str
    audience_roles: Optional[List[str]] = None  # roles to target
    class_ids: Optional[List[str]] = None
    pinned: Optional[bool] = False
    attachments: Optional[List[dict]] = None

@router.get('')
async def list_announcements(user = Depends(get_current_user), tenant_id: str = Depends(get_tenant_id),
                            skip: int = 0, limit: int = 50):
    user_roles = set(user.get('roles', []))
    q = {'tenant_id': tenant_id, 'is_deleted': {'$ne': True}}
    items = await db.announcements.find(q, {'_id': 0}).sort('created_at', -1).skip(skip).limit(limit).to_list(limit)
    out = []
    for a in items:
        ar = set(a.get('audience_roles') or [])
        if not ar or (ar & user_roles):
            out.append(clean_doc(a))
    return out

@router.post('')
async def create_announcement(payload: AnnouncementIn,
                              user = Depends(require_roles(*[r.value for r in (ADMIN_ROLES | STAFF_ROLES)])),
                              tenant_id: str = Depends(get_tenant_id)):
    doc = {'id': new_id(), 'tenant_id': tenant_id, **payload.model_dump(),
           'created_by': user['id'],
           'author_name': f"{user.get('first_name','')} {user.get('last_name','')}".strip(),
           'is_deleted': False, 'created_at': now_iso(), 'updated_at': now_iso()}
    await db.announcements.insert_one(doc)
    return clean_doc(doc)

@router.delete('/{aid}')
async def delete_announcement(aid: str,
                              user = Depends(require_roles(*[r.value for r in ADMIN_ROLES])),
                              tenant_id: str = Depends(get_tenant_id)):
    await db.announcements.update_one({'id': aid, 'tenant_id': tenant_id}, {'$set': {'is_deleted': True}})
    return {'ok': True}
