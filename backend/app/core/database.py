from motor.motor_asyncio import AsyncIOMotorClient
from app.core.config import settings

client = AsyncIOMotorClient(settings.MONGO_URL)
db = client[settings.DB_NAME]

async def ensure_indexes():
    # Unique indexes
    await db.tenants.create_index('code', unique=True)
    await db.users.create_index([('email', 1)], unique=True)
    # Tenant-scoped indexes (compound)
    for coll in ['students', 'staff', 'classes', 'sections', 'subjects',
                 'academic_years', 'attendance_records', 'exams', 'exam_subjects',
                 'marks', 'fee_categories', 'fee_structures', 'fee_invoices',
                 'payments', 'announcements', 'audit_logs', 'class_subjects',
                 'payment_transactions']:
        await db[coll].create_index('tenant_id')
    await db.students.create_index([('tenant_id', 1), ('admission_no', 1)], unique=True)
    await db.staff.create_index([('tenant_id', 1), ('employee_id', 1)], unique=True)
