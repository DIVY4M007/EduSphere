from datetime import datetime, timezone
import uuid
from app.core.database import db

async def write_audit(*, tenant_id: str | None, user_id: str | None, action: str,
                     entity_type: str, entity_id: str | None = None,
                     before: dict | None = None, after: dict | None = None,
                     meta: dict | None = None):
    doc = {
        'id': str(uuid.uuid4()),
        'tenant_id': tenant_id,
        'user_id': user_id,
        'action': action,
        'entity_type': entity_type,
        'entity_id': entity_id,
        'before': before,
        'after': after,
        'meta': meta or {},
        'created_at': datetime.now(timezone.utc).isoformat(),
    }
    await db.audit_logs.insert_one(doc)
    return doc
