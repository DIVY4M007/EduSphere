from fastapi import APIRouter, HTTPException, Depends, Body
from pydantic import BaseModel, Field
from typing import Optional, List
from app.core.database import db
from app.core.security import hash_password, verify_password, create_access_token, create_refresh_token, decode_token
from app.core.deps import get_current_user
from app.core.utils import now_iso, new_id, clean_doc
from app.core.audit import write_audit

router = APIRouter(prefix='/auth', tags=['auth'])

class LoginIn(BaseModel):
    email: str
    password: str

class TokenOut(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = 'bearer'
    user: dict

class RefreshIn(BaseModel):
    refresh_token: str

@router.post('/login', response_model=TokenOut)
async def login(payload: LoginIn):
    user = await db.users.find_one({'email': payload.email.lower(), 'is_deleted': {'$ne': True}})
    if not user or not verify_password(payload.password, user['password_hash']):
        raise HTTPException(status_code=401, detail='Invalid email or password')
    if user.get('status') == 'disabled':
        raise HTTPException(status_code=403, detail='User disabled')
    access = create_access_token(user['id'], user.get('tenant_id'), user.get('roles', []))
    refresh, jti = create_refresh_token(user['id'], user.get('tenant_id'))
    # Rotate: keep last 5 active jtis
    jtis = (user.get('refresh_jtis') or [])[-4:] + [jti]
    await db.users.update_one({'id': user['id']}, {'$set': {'refresh_jtis': jtis, 'last_login': now_iso()}})
    return {'access_token': access, 'refresh_token': refresh, 'user': clean_doc({k: v for k, v in user.items() if k != 'password_hash'})}

@router.post('/refresh', response_model=TokenOut)
async def refresh(payload: RefreshIn):
    try:
        claims = decode_token(payload.refresh_token)
    except ValueError as e:
        raise HTTPException(status_code=401, detail=str(e))
    if claims.get('type') != 'refresh':
        raise HTTPException(status_code=401, detail='Wrong token type')
    user = await db.users.find_one({'id': claims.get('sub'), 'is_deleted': {'$ne': True}})
    if not user:
        raise HTTPException(status_code=401, detail='User not found')
    jti = claims.get('jti')
    if jti not in (user.get('refresh_jtis') or []):
        raise HTTPException(status_code=401, detail='Refresh token revoked')
    # rotate
    new_jtis = [j for j in user.get('refresh_jtis', []) if j != jti]
    access = create_access_token(user['id'], user.get('tenant_id'), user.get('roles', []))
    new_refresh, new_jti = create_refresh_token(user['id'], user.get('tenant_id'))
    new_jtis.append(new_jti)
    await db.users.update_one({'id': user['id']}, {'$set': {'refresh_jtis': new_jtis[-5:]}})
    return {'access_token': access, 'refresh_token': new_refresh,
            'user': clean_doc({k: v for k, v in user.items() if k != 'password_hash'})}

@router.post('/logout')
async def logout(user = Depends(get_current_user)):
    await db.users.update_one({'id': user['id']}, {'$set': {'refresh_jtis': []}})
    await write_audit(tenant_id=user.get('tenant_id'), user_id=user['id'], action='LOGOUT',
                      entity_type='User', entity_id=user['id'])
    return {'ok': True}

@router.get('/me')
async def me(user = Depends(get_current_user)):
    if user.get('tenant_id'):
        tenant = await db.tenants.find_one({'id': user['tenant_id']}, {'_id': 0})
        user['tenant'] = clean_doc(tenant)
    return clean_doc(user)
