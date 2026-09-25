"""AI 모듈 내부에서 주고받는 데이터 구조."""

from typing import Any, Literal

from pydantic import BaseModel, Field


class AIMessage(BaseModel):
    """대화 한 턴. Responses API의 `input` 항목으로 그대로 변환된다."""

    role: Literal["user", "assistant"]
    content: str = Field(min_length=1)


class AIToolCall(BaseModel):
    """모델이 요청한 도구 호출. 아직 실행하지 않은 상태다."""

    call_id: str
    name: str
    arguments: dict[str, Any]


class AIReply(BaseModel):
    """`generate_reply`의 결과."""

    text: str
    tool_calls: list[AIToolCall] = Field(default_factory=list)
    model: str
    response_id: str
