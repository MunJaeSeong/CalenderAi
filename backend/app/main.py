from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.database import get_db
from app.routers import events, users

app = FastAPI(title="CalenderAi API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(users.router)
app.include_router(events.router)


@app.get("/")
def read_root() -> dict[str, str]:
    """서버가 떠 있는지 확인하는 기본 엔드포인트."""
    return {"message": "CalenderAi API is running"}


@app.get("/health")
def health_check(db: Session = Depends(get_db)) -> dict[str, str]:
    """쿼리를 한 번 날려 DB 연결까지 살아 있는지 확인한다."""
    db.execute(text("SELECT 1"))
    return {"status": "ok"}
