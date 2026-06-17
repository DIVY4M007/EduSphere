import os
from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent.parent
load_dotenv(ROOT_DIR / '.env')

class Settings:
    MONGO_URL: str = os.environ['MONGO_URL']
    DB_NAME: str = os.environ.get('DB_NAME', 'edusphere_erp')
    JWT_SECRET: str = os.environ.get('JWT_SECRET', 'change-me')
    JWT_ALGO: str = os.environ.get('JWT_ALGO', 'HS256')
    JWT_ACCESS_MIN: int = int(os.environ.get('JWT_ACCESS_MIN', 60))
    JWT_REFRESH_DAYS: int = int(os.environ.get('JWT_REFRESH_DAYS', 7))
    EMERGENT_LLM_KEY: str = os.environ.get('EMERGENT_LLM_KEY', '')
    STRIPE_API_KEY: str = os.environ.get('STRIPE_API_KEY', '')
    APP_NAME: str = os.environ.get('APP_NAME', 'EduSphere ERP')
    CORS_ORIGINS: str = os.environ.get('CORS_ORIGINS', '*')

settings = Settings()
