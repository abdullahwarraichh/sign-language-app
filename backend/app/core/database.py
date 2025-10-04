"""
Database configuration and session management
"""

from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from app.core.config import settings
import logging

# Choose engine options based on driver
DATABASE_URL = settings.DATABASE_URL
is_sqlite = DATABASE_URL.startswith("sqlite")

engine_kwargs = {
    "pool_pre_ping": True,
    "echo": False,
}

if is_sqlite:
    # Needed for SQLite in multithreaded contexts
    engine_kwargs["connect_args"] = {"check_same_thread": False}

# Create database engine
logger = logging.getLogger(__name__)

try:
    engine = create_engine(DATABASE_URL, **engine_kwargs)
except ModuleNotFoundError as e:
    # Friendly fallback when Postgres driver isn't installed locally
    if not is_sqlite and 'psycopg2' in str(e):
        fallback_url = "sqlite:///./app.db"
        logger.warning(
            "Postgres driver not found; falling back to SQLite at %s. "
            "Set DATABASE_URL to Postgres and install psycopg2-binary to use Postgres.",
            fallback_url,
        )
        engine = create_engine(
            fallback_url,
            connect_args={"check_same_thread": False},
            pool_pre_ping=True,
            echo=False,
        )
    else:
        raise

# Create session factory
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Create base class for models
Base = declarative_base()

def get_db():
    """Dependency to get database session"""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
