"""OpenAI 호출을 감싸는 얇은 서비스 계층.

현재는 연동 기초만 제공한다. 도구 호출을 실제로 실행하거나 DB에 반영하는
오케스트레이션, 그리고 이 기능을 노출하는 라우터는 아직 없다.
"""

import json
from collections.abc import Sequence
from datetime import datetime, timezone
from typing import Any

from app.ai.client import require_async_openai
from app.ai.prompts import build_instructions
from app.ai.schemas import AIMessage, AIReply, AIToolCall
from app.ai.tools import CALENDAR_TOOLS
from app.config import settings


def _to_input(messages: Sequence[AIMessage]) -> list[dict[str, str]]:
    """대화 기록을 Responses API의 `input` 배열로 변환한다."""
    return [{"role": m.role, "content": m.content} for m in messages]


def _parse_tool_calls(output: Sequence[Any]) -> list[AIToolCall]:
    """응답 출력에서 function_call 항목만 골라낸다.

    `arguments`는 JSON 문자열로 오므로 dict로 파싱한다. 모델이 깨진 JSON을
    보내는 경우가 있어 실패한 호출은 조용히 건너뛴다.
    """
    calls: list[AIToolCall] = []
    for item in output:
        if getattr(item, "type", None) != "function_call":
            continue
        try:
            arguments = json.loads(item.arguments or "{}")
        except json.JSONDecodeError:
            continue
        calls.append(
            AIToolCall(call_id=item.call_id, name=item.name, arguments=arguments)
        )
    return calls


async def generate_reply(
    messages: Sequence[AIMessage],
    *,
    user_timezone: str = "Asia/Seoul",
    use_tools: bool = True,
) -> AIReply:
    """대화 기록을 모델에 넘기고 답변과 도구 호출 요청을 받아온다.

    도구 호출은 파싱만 하고 실행하지는 않는다. 호출 결과를 모델에 되돌려주는
    루프는 CRUD 바인딩과 함께 다음 단계에서 붙인다.
    """
    client = require_async_openai()
    now_iso = datetime.now(timezone.utc).isoformat(timespec="seconds")

    response = await client.responses.create(
        model=settings.openai_model,
        instructions=build_instructions(now_iso=now_iso, timezone=user_timezone),
        input=_to_input(messages),
        tools=CALENDAR_TOOLS if use_tools else [],
        max_output_tokens=settings.openai_max_output_tokens,
    )

    return AIReply(
        text=response.output_text,
        tool_calls=_parse_tool_calls(response.output),
        model=response.model,
        response_id=response.id,
    )


async def embed_text(text: str) -> list[float]:
    """RAG 검색용 임베딩 벡터를 만든다."""
    client = require_async_openai()
    response = await client.embeddings.create(
        model=settings.openai_embedding_model,
        input=text,
    )
    return response.data[0].embedding


async def transcribe(audio: bytes, *, filename: str = "audio.m4a") -> str:
    """음성 데이터를 텍스트로 변환한다."""
    client = require_async_openai()
    response = await client.audio.transcriptions.create(
        model=settings.openai_transcribe_model,
        file=(filename, audio),
    )
    return response.text
