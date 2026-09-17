from collections.abc import Generator

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker
from sqlalchemy.pool import NullPool

from app.config import settings


class Base(DeclarativeBase):
    """모든 ORM 모델의 공통 베이스."""


engine_kwargs: dict = {"pool_pre_ping": True}
# 6543 포트는 Supabase 트랜잭션 풀러라 클라이언트 쪽에서 다시 풀링하면 안 된다
if ":6543" in settings.database_url:
    engine_kwargs["poolclass"] = NullPool
if "supabase.com" in settings.database_url and "sslmode=" not in settings.database_url:
    engine_kwargs["connect_args"] = {"sslmode": "require"}

engine = create_engine(settings.database_url, **engine_kwargs)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, expire_on_commit=False)


def get_db() -> Generator[Session, None, None]:
    """요청마다 DB 세션을 만들고 응답 후 닫는 FastAPI 의존성."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
