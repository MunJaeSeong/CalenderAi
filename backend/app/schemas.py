import uuid
from datetime import datetime, timezone

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator, model_validator


class UserCreate(BaseModel):
    """유저 생성 요청. `password`(Auth 신규 생성) 또는 `id`(기존 Auth 유저) 중 하나가 필요하다."""

    email: EmailStr
    name: str | None = None
    password: str | None = Field(default=None, min_length=6)
    id: uuid.UUID | None = None


class UserResponse(BaseModel):
    """유저 응답 본문."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    email: str
    name: str | None
    created_at: datetime
    updated_at: datetime


def _as_utc(value: datetime) -> datetime:
    """timestamptz 컬럼과 맞추기 위해 타임존 없는 값은 UTC로 간주한다."""
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value


class EventCreate(BaseModel):
    """일정 생성 요청."""

    title: str = Field(min_length=1)
    description: str | None = None
    start_time: datetime
    end_time: datetime
    location: str | None = None
    category_id: uuid.UUID | None = None

    @field_validator("start_time", "end_time")
    @classmethod
    def ensure_timezone(cls, value: datetime) -> datetime:
        """시작/종료 시각에 타임존을 보정한다."""
        return _as_utc(value)

    @model_validator(mode="after")
    def validate_time_range(self) -> "EventCreate":
        """종료 시각이 시작 시각보다 뒤인지 검증한다."""
        if self.end_time <= self.start_time:
            raise ValueError("end_time must be after start_time")
        return self


class EventUpdate(BaseModel):
    """일정 부분 수정 요청. 보낸 필드만 변경된다."""

    title: str | None = Field(default=None, min_length=1)
    description: str | None = None
    start_time: datetime | None = None
    end_time: datetime | None = None
    location: str | None = None
    category_id: uuid.UUID | None = None

    @field_validator("start_time", "end_time")
    @classmethod
    def ensure_timezone(cls, value: datetime | None) -> datetime | None:
        """값이 있을 때만 타임존을 보정한다."""
        if value is None:
            return value
        return _as_utc(value)

    @model_validator(mode="after")
    def validate_time_range(self) -> "EventUpdate":
        """두 시각을 모두 보낸 경우에만 순서를 검증한다. 한쪽만 보낸 경우는 라우터에서 확인한다."""
        if (
            self.start_time is not None
            and self.end_time is not None
            and self.end_time <= self.start_time
        ):
            raise ValueError("end_time must be after start_time")
        return self


class EventResponse(BaseModel):
    """일정 응답 본문."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    user_id: uuid.UUID
    category_id: uuid.UUID | None
    title: str
    description: str | None
    start_time: datetime
    end_time: datetime
    location: str | None
    created_at: datetime
    updated_at: datetime
