from fastapi import Depends, HTTPException, status, Header, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from typing import Optional, List
from app.core.security import decode_token
from app.core.database import db
from app.core.roles import Role

bearer = HTTPBearer(auto_error=False)

async def get_current_user(credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer),
                          x_tenant_id: Optional[str] = Header(default=None)):
    if not credentials:
        raise HTTPException(status_code=401, detail='Not authenticated')
    try:
        payload = decode_token(credentials.credentials)
    except ValueError as e:
        raise HTTPException(status_code=401, detail=str(e))
    if payload.get('type') != 'access':
        raise HTTPException(status_code=401, detail='Wrong token type')
    user_id = payload.get('sub')
    user = await db.users.find_one({'id': user_id, 'is_deleted': {'$ne': True}}, {'_id': 0, 'password_hash': 0})
    if not user:
        raise HTTPException(status_code=401, detail='User not found')
    if user.get('status') == 'disabled':
        raise HTTPException(status_code=403, detail='User disabled')
    # Determine effective tenant: super admin can act as a tenant if X-Tenant-Id given
    user_roles = user.get('roles', [])
    if Role.SUPER_ADMIN.value in user_roles and x_tenant_id:
        user['_effective_tenant_id'] = x_tenant_id
    else:
        user['_effective_tenant_id'] = user.get('tenant_id')
    return user

def require_roles(*allowed: str):
    allowed_set = set(allowed)
    async def _checker(user = Depends(get_current_user)):
        if not (set(user.get('roles', [])) & allowed_set):
            raise HTTPException(status_code=403, detail='Insufficient role')
        return user
    return _checker

async def get_tenant_id(user = Depends(get_current_user)) -> str:
    tid = user.get('_effective_tenant_id')
    if not tid:
        raise HTTPException(status_code=400, detail='No tenant context')
    return tid
