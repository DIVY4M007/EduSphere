from fastapi import FastAPI, APIRouter
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
import os
import logging
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

from app.core.database import client, db, ensure_indexes  # noqa
from app.core.config import settings  # noqa
from app.routers import auth as auth_router
from app.routers import tenants as tenants_router
from app.routers import students as students_router
from app.routers import payments as payments_router
from app.routers import webhooks as webhooks_router
from app.routers import ai as ai_router
from app.routers import academics as academics_router
from app.routers import staff as staff_router
from app.routers import attendance as attendance_router
from app.routers import exams as exams_router
from app.routers import fees as fees_router
from app.routers import announcements as announcements_router
from app.routers import dashboard as dashboard_router
from app.routers import imports as imports_router
from app.routers import settings as settings_router
from app.routers import users as users_router
from app.seed import run_seed

app = FastAPI(title=settings.APP_NAME, version='1.0.0')

# Versioned router for API
api_router = APIRouter(prefix='/api')
api_v1 = APIRouter(prefix='/v1')

api_v1.include_router(auth_router.router)
api_v1.include_router(tenants_router.router)
api_v1.include_router(students_router.router)
api_v1.include_router(staff_router.router)
api_v1.include_router(academics_router.router)
api_v1.include_router(attendance_router.router)
api_v1.include_router(exams_router.router)
api_v1.include_router(fees_router.router)
api_v1.include_router(payments_router.router)
api_v1.include_router(announcements_router.router)
api_v1.include_router(dashboard_router.router)
api_v1.include_router(imports_router.router)
api_v1.include_router(settings_router.router)
api_v1.include_router(users_router.router)
api_v1.include_router(ai_router.router)

api_router.include_router(api_v1)
api_router.include_router(webhooks_router.router)

@api_router.get('/')
async def root():
    return {'app': settings.APP_NAME, 'version': '1.0.0', 'status': 'ok'}

@api_router.get('/healthz')
async def healthz():
    try:
        await db.command('ping')
        return {'ok': True}
    except Exception as e:
        return {'ok': False, 'error': str(e)}

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=['*'],
    allow_headers=['*'],
)

logging.basicConfig(level=logging.INFO,
                    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

@app.on_event('startup')
async def on_start():
    try:
        await run_seed()
        logger.info('Seed completed')
    except Exception as e:
        logger.exception('Seed failed: %s', e)

@app.on_event('shutdown')
async def shutdown_db_client():
    client.close()
