from datetime import datetime, timedelta, timezone
from typing import Any, Dict, Optional
import uuid
from jose import jwt, JWTError
from passlib.context import CryptContext
from app.core.config import settings

pwd_ctx = CryptContext(schemes=['bcrypt'], deprecated='auto', bcrypt__rounds=12)

def hash_password(plain: str) -> str:
    return pwd_ctx.hash(plain)

def verify_password(plain: str, hashed: str) -> bool:
    try:
        return pwd_ctx.verify(plain, hashed)
    except Exception:
        return False

def _now() -> datetime:
    return datetime.now(timezone.utc)

def create_access_token(sub: str, tenant_id: Optional[str], roles: list[str], extra: Optional[Dict[str, Any]] = None) -> str:
    payload = {
        'sub': sub,
        'tenant_id': tenant_id,
        'roles': roles,
        'type': 'access',
        'jti': str(uuid.uuid4()),
        'iat': int(_now().timestamp()),
        'exp': int((_now() + timedelta(minutes=settings.JWT_ACCESS_MIN)).timestamp()),
    }
    if extra:
        payload.update(extra)
    return jwt.encode(payload, settings.JWT_SECRET, algorithm=settings.JWT_ALGO)

def create_refresh_token(sub: str, tenant_id: Optional[str]) -> tuple[str, str]:
    jti = str(uuid.uuid4())
    payload = {
        'sub': sub,
        'tenant_id': tenant_id,
        'type': 'refresh',
        'jti': jti,
        'iat': int(_now().timestamp()),
        'exp': int((_now() + timedelta(days=settings.JWT_REFRESH_DAYS)).timestamp()),
    }
    return jwt.encode(payload, settings.JWT_SECRET, algorithm=settings.JWT_ALGO), jti

def decode_token(token: str) -> Dict[str, Any]:
    try:
        return jwt.decode(token, settings.JWT_SECRET, algorithms=[settings.JWT_ALGO])
    except JWTError as e:
        raise ValueError(f'invalid token: {e}')
