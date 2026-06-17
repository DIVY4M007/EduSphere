from fastapi import APIRouter, Depends
from app.core.deps import get_current_user, get_tenant_id
from app.core.database import db
from datetime import datetime, timedelta, timezone

router = APIRouter(prefix='/dashboard', tags=['dashboard'])

@router.get('/overview')
async def overview(user = Depends(get_current_user), tenant_id: str = Depends(get_tenant_id)):
    students = await db.students.count_documents({'tenant_id': tenant_id, 'is_deleted': {'$ne': True}})
    staff = await db.staff.count_documents({'tenant_id': tenant_id, 'is_deleted': {'$ne': True}})
    classes = await db.classes.count_documents({'tenant_id': tenant_id, 'is_deleted': {'$ne': True}})
    sections = await db.sections.count_documents({'tenant_id': tenant_id, 'is_deleted': {'$ne': True}})
    # Fee
    fee_outstanding_agg = await db.fee_invoices.aggregate([
        {'$match': {'tenant_id': tenant_id, 'status': {'$ne': 'paid'}, 'is_deleted': {'$ne': True}}},
        {'$group': {'_id': None, 'total': {'$sum': '$balance'}, 'count': {'$sum': 1}}}
    ]).to_list(1)
    fee_collected_agg = await db.fee_invoices.aggregate([
        {'$match': {'tenant_id': tenant_id, 'is_deleted': {'$ne': True}}},
        {'$group': {'_id': None, 'paid': {'$sum': '$paid'}}}
    ]).to_list(1)
    outstanding = (fee_outstanding_agg[0]['total'] if fee_outstanding_agg else 0)
    outstanding_count = (fee_outstanding_agg[0]['count'] if fee_outstanding_agg else 0)
    collected = (fee_collected_agg[0]['paid'] if fee_collected_agg else 0)
    # Attendance %
    today_iso = datetime.now(timezone.utc).date().isoformat()
    att_pipeline = [
        {'$match': {'tenant_id': tenant_id}},
        {'$unwind': '$entries'},
        {'$group': {'_id': '$entries.status', 'count': {'$sum': 1}}}
    ]
    att = await db.attendance_records.aggregate(att_pipeline).to_list(10)
    att_map = {a['_id']: a['count'] for a in att}
    att_total = sum(att_map.values()) or 1
    att_pct = round(att_map.get('P', 0) / att_total * 100, 1)
    # Recent announcements
    ann = await db.announcements.find({'tenant_id': tenant_id, 'is_deleted': {'$ne': True}}, {'_id': 0}).sort('created_at', -1).limit(5).to_list(5)
    # Attendance trend last 14 days
    days = []
    today_dt = datetime.now(timezone.utc).date()
    for i in range(13, -1, -1):
        d = (today_dt - timedelta(days=i)).isoformat()
        rec = await db.attendance_records.aggregate([
            {'$match': {'tenant_id': tenant_id, 'date': d}},
            {'$unwind': '$entries'},
            {'$group': {'_id': '$entries.status', 'count': {'$sum': 1}}}
        ]).to_list(10)
        m = {x['_id']: x['count'] for x in rec}
        t = sum(m.values()) or 0
        days.append({'date': d, 'present': m.get('P', 0), 'absent': m.get('A', 0),
                    'late': m.get('L', 0), 'percentage': round(m.get('P', 0) / t * 100, 1) if t else 0})
    return {
        'kpis': {
            'students': students, 'staff': staff, 'classes': classes, 'sections': sections,
            'attendance_pct': att_pct,
            'fee_outstanding': outstanding, 'fee_outstanding_count': outstanding_count,
            'fee_collected': collected,
        },
        'attendance_trend': days,
        'announcements': [{k: v for k, v in a.items()} for a in ann],
        'today': today_iso,
    }

@router.get('/my-summary')
async def my_summary(user = Depends(get_current_user), tenant_id: str = Depends(get_tenant_id)):
    """For Parent/Student dashboards."""
    roles = set(user.get('roles', []))
    # Find the linked student by email match (v1 simple link)
    student = None
    if 'STUDENT' in roles or 'PARENT' in roles:
        student = await db.students.find_one({'tenant_id': tenant_id, '$or': [
            {'email': user.get('email')},
            {'guardian.email': user.get('email')}
        ]}, {'_id': 0})
        if not student:
            # take any one for demo if exists
            student = await db.students.find_one({'tenant_id': tenant_id, 'is_deleted': {'$ne': True}}, {'_id': 0})
    return {'student': student}
