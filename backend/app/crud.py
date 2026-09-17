from __future__ import annotations

import uuid
from datetime import datetime

from sqlalchemy import delete, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import Event, EventCategory, User
from app.schemas import EventCreate, EventUpdate, UserCreate


def get_user(db: Session, user_id: uuid.UUID) -> User | None:
    """id로 유저를 조회한다."""
    return db.get(User, user_id)


def get_user_by_email(db: Session, email: str) -> User | None:
    """이메일로 유저를 조회한다. 가입 중복 확인에 사용한다."""
    return db.scalar(select(User).where(User.email == email))


def create_user(db: Session, payload: UserCreate, user_id: uuid.UUID) -> User:
    """주어진 id로 `public.users` 행을 생성한다. id는 `auth.users`에 존재해야 한다."""
    user = User(id=user_id, email=str(payload.email), name=payload.name)
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def upsert_user(db: Session, payload: UserCreate, user_id: uuid.UUID) -> User:
    """프로필이 없으면 생성하고, 있으면 이메일과 이름을 갱신한다."""
    user = db.get(User, user_id)
    if user is None:
        return create_user(db, payload, user_id)

    user.email = str(payload.email)
    user.name = payload.name
    db.commit()
    db.refresh(user)
    return user


def delete_user(db: Session, user: User) -> None:
    """유저와 그에 속한 일정·카테고리를 한 트랜잭션에서 삭제한다."""
    db.execute(delete(Event).where(Event.user_id == user.id))
    db.execute(delete(EventCategory).where(EventCategory.user_id == user.id))
    db.delete(user)
    db.commit()


def list_events(
    db: Session,
    user_id: uuid.UUID,
    start_time: datetime | None = None,
    end_time: datetime | None = None,
) -> list[Event]:
    """유저의 일정을 시작 시각 오름차순으로 조회한다.

    기간을 주면 구간에 걸쳐 있는 일정까지 포함되도록 겹침(overlap) 조건으로 필터링한다.
    """
    stmt = select(Event).where(Event.user_id == user_id)
    if start_time is not None:
        stmt = stmt.where(Event.end_time >= start_time)
    if end_time is not None:
        stmt = stmt.where(Event.start_time <= end_time)
    stmt = stmt.order_by(Event.start_time.asc())
    return list(db.scalars(stmt).all())


def get_event(db: Session, event_id: uuid.UUID) -> Event | None:
    """id로 일정을 조회한다."""
    return db.get(Event, event_id)


def get_category(db: Session, category_id: uuid.UUID) -> EventCategory | None:
    """id로 카테고리를 조회한다. 소유자 검증에 사용한다."""
    return db.get(EventCategory, category_id)


def create_event(db: Session, user_id: uuid.UUID, payload: EventCreate) -> Event:
    """유저에게 새 일정을 저장한다."""
    event = Event(
        user_id=user_id,
        category_id=payload.category_id,
        title=payload.title,
        description=payload.description,
        start_time=payload.start_time,
        end_time=payload.end_time,
        location=payload.location,
    )
    db.add(event)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise
    db.refresh(event)
    return event


def update_event(db: Session, event: Event, payload: EventUpdate) -> Event:
    """요청에 명시된 필드만 반영한다. 명시하지 않은 필드는 기존 값을 유지한다."""
    data = payload.model_dump(exclude_unset=True)
    for field, value in data.items():
        setattr(event, field, value)
    db.commit()
    db.refresh(event)
    return event


def delete_event(db: Session, event: Event) -> None:
    """일정을 삭제한다."""
    db.delete(event)
    db.commit()
