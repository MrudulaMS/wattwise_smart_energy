import ssl
from collections.abc import Generator
from urllib.parse import parse_qs, urlencode, urlparse, urlunparse

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.core.config import get_settings


class Base(DeclarativeBase):
    pass


def _strip_sslmode_query(db_url: str) -> str:
    parsed = urlparse(db_url)
    if not parsed.query:
        return db_url
    params = parse_qs(parsed.query, keep_blank_values=True)
    params.pop("sslmode", None)
    new_query = urlencode(params, doseq=True)
    return urlunparse(parsed._replace(query=new_query))


def _build_engine():
    settings = get_settings()
    db_url = settings.DATABASE_URL.strip()

    # Normalize postgres:// or postgresql:// to SQLAlchemy + pure-Python pg8000 driver
    # (works across all Python versions on Vercel serverless without binary wheel issues)
    if db_url.startswith("postgres://"):
        db_url = db_url.replace("postgres://", "postgresql+pg8000://", 1)
    elif db_url.startswith("postgresql://"):
        db_url = db_url.replace("postgresql://", "postgresql+pg8000://", 1)

    connect_args: dict = {}
    if db_url.startswith("sqlite"):
        connect_args = {"check_same_thread": False}
    elif db_url.startswith("postgresql+psycopg"):
        # Disable server-side prepared statements for compatibility with Supabase PgBouncer pooler (port 6543)
        connect_args = {"prepare_threshold": None}
    elif db_url.startswith("postgresql+pg8000"):
        db_url = _strip_sslmode_query(db_url)
        host = (urlparse(db_url).hostname or "").lower()
        if host not in {"localhost", "127.0.0.1"}:
            # Supabase PgBouncer pooler uses a custom CA chain not in the default serverless trust store
            ssl_context = ssl.create_default_context()
            ssl_context.check_hostname = False
            ssl_context.verify_mode = ssl.CERT_NONE
            connect_args = {"ssl_context": ssl_context}

    return create_engine(
        db_url,
        connect_args=connect_args,
        pool_pre_ping=True,
    )


engine = _build_engine()
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
