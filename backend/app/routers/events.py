from __future__ import annotations

import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app import crud
from app.database import get_db
from app.models import Event
from app.schemas import EventCreate, EventResponse, EventUpdate

router = APIRouter(tags=["events"])


def _get_user_or_404(db: Session, user_id: uuid.UUID) -> None:
    """유저가 존재하지 않으면 404를 발생시킨다."""
    if crud.get_user(db, user_id) is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")


def _get_event_or_404(db: Session, event_id: uuid.UUID) -> Event:
    """일정을 조회하고, 없으면 404를 발생시킨다."""
    event = crud.get_event(db, event_id)
    if event is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Event not found")
    return event


def _validate_category(db: Session, user_id: uuid.UUID, category_id: uuid.UUID | None) -> None:
    """카테고리가 해당 유저의 소유인지 확인한다. 다른 유저의 카테고리는 400으로 거부한다."""
    if category_id is None:
        return
    category = crud.get_category(db, category_id)
    if category is None or category.user_id != user_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="category_id is invalid for this user",
        )


def _validate_updated_time_range(event: Event, payload: EventUpdate) -> None:
    """부분 수정 시 기존 값과 합쳐진 최종 시간 범위가 유효한지 검증한다."""
    start_time = payload.start_time if payload.start_time is not None else event.start_time
    end_time = payload.end_time if payload.end_time is not None else event.end_time
    if end_time <= start_time:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="end_time must be after start_time",
        )


@router.get("/users/{user_id}/events", response_model=list[EventResponse])
def list_events(
    user_id: uuid.UUID,
    start_time: datetime | None = Query(default=None),
    end_time: datetime | None = Query(default=None),
    db: Session = Depends(get_db),
) -> list[EventResponse]:
    """유저의 일정 목록을 시작 시각 오름차순으로 반환한다.

    `start_time`, `end_time`을 주면 해당 구간과 겹치는 일정만 조회한다.
    """
    _get_user_or_404(db, user_id)
    return crud.list_events(db, user_id, start_time=start_time, end_time=end_time)


@router.post(
    "/users/{user_id}/events",
    response_model=EventResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_event(
    user_id: uuid.UUID,
    payload: EventCreate,
    db: Session = Depends(get_db),
) -> EventResponse:
    """유저에게 새 일정을 생성한다."""
    _get_user_or_404(db, user_id)
    _validate_category(db, user_id, payload.category_id)
    try:
        return crud.create_event(db, user_id, payload)
    except IntegrityError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Failed to create event",
        ) from exc


@router.get("/events/{event_id}", response_model=EventResponse)
def get_event(event_id: uuid.UUID, db: Session = Depends(get_db)) -> EventResponse:
    """일정 하나를 조회한다."""
    return _get_event_or_404(db, event_id)


@router.patch("/events/{event_id}", response_model=EventResponse)
def update_event(
    event_id: uuid.UUID,
    payload: EventUpdate,
    db: Session = Depends(get_db),
) -> EventResponse:
    """일정을 부분 수정한다. 요청 본문에 포함된 필드만 변경된다."""
    event = _get_event_or_404(db, event_id)
    _validate_updated_time_range(event, payload)
    category_id = payload.category_id if "category_id" in payload.model_fields_set else event.category_id
    _validate_category(db, event.user_id, category_id)
    return crud.update_event(db, event, payload)


@router.delete("/events/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_event(event_id: uuid.UUID, db: Session = Depends(get_db)) -> None:
    """일정을 삭제한다."""
    event = _get_event_or_404(db, event_id)
    crud.delete_event(db, event)
