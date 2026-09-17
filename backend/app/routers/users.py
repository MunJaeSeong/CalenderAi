from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app import crud
from app.config import settings
from app.database import get_db
from app.schemas import UserCreate, UserResponse
from app.supabase_admin import create_auth_user, delete_auth_user

router = APIRouter(prefix="/users", tags=["users"])


@router.post("", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def create_user(payload: UserCreate, db: Session = Depends(get_db)) -> UserResponse:
    """유저를 생성한다.

    `public.users.id`가 `auth.users.id`를 참조하므로 두 가지 경로를 지원한다.
    - `password`를 주면 Supabase Auth에 유저를 먼저 만들고 그 id로 프로필을 생성한다.
    - `id`를 주면 이미 존재하는 `auth.users` 행에 대한 프로필만 생성한다.
    """
    existing = crud.get_user_by_email(db, str(payload.email))
    if existing is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email already exists")

    auth_user_id: uuid.UUID | None = None
    if payload.password and settings.supabase_enabled:
        try:
            auth_user_id = create_auth_user(str(payload.email), payload.password, payload.name)
        except Exception as exc:
            message = str(exc).lower()
            if "already" in message or "registered" in message or "exists" in message:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="Auth user already exists",
                ) from exc
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Failed to create auth user",
            ) from exc
        user_id = auth_user_id
    elif payload.id is not None:
        user_id = payload.id
    elif payload.password and not settings.supabase_enabled:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Supabase admin credentials are required to create an auth user. Provide id for an existing auth.users row, or set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.",
        )
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Provide password to create a new auth user, or id of an existing auth.users row.",
        )

    try:
        user = crud.upsert_user(db, payload, user_id)
    except IntegrityError as exc:
        db.rollback()
        # 프로필 생성에 실패하면 방금 만든 Auth 유저도 되돌려 고아 계정을 남기지 않는다
        if auth_user_id is not None:
            delete_auth_user(auth_user_id)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Failed to create public.users row. The id must exist in auth.users.",
        ) from exc

    return user


@router.get("/{user_id}", response_model=UserResponse)
def get_user(user_id: uuid.UUID, db: Session = Depends(get_db)) -> UserResponse:
    """유저 프로필을 조회한다."""
    user = crud.get_user(db, user_id)
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    return user


@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_user(user_id: uuid.UUID, db: Session = Depends(get_db)) -> None:
    """유저의 일정·카테고리·프로필과 Supabase Auth 계정을 함께 삭제한다."""
    user = crud.get_user(db, user_id)
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    crud.delete_user(db, user)
    try:
        delete_auth_user(user_id)
    except Exception:
        # DB 쪽 데이터는 이미 지워졌으므로 Auth 삭제 실패로 응답을 실패시키지 않는다
        pass
