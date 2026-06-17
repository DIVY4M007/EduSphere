from datetime import datetime, timezone, date
from typing import Any
import uuid

def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()

def new_id() -> str:
    return str(uuid.uuid4())

def _serialize(value: Any) -> Any:
    if isinstance(value, (datetime, date)):
        return value.isoformat()
    if isinstance(value, dict):
        return {k: _serialize(v) for k, v in value.items() if k != '_id'}
    if isinstance(value, list):
        return [_serialize(v) for v in value]
    return value

def clean_doc(doc: dict | None) -> dict | None:
    if not doc:
        return doc
    return _serialize({k: v for k, v in doc.items() if k != '_id'})
