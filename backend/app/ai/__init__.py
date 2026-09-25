"""OpenAI 연동 모듈.

아직 라우터에 연결되어 있지 않으며, 프론트엔드에 노출되는 엔드포인트도 없다.
"""

from app.ai.client import (
    OpenAINotConfiguredError,
    get_async_openai,
    get_openai,
    require_async_openai,
)
from app.ai.schemas import AIMessage, AIReply, AIToolCall
from app.ai.service import embed_text, generate_reply, transcribe
from app.ai.tools import CALENDAR_TOOLS

__all__ = [
    "AIMessage",
    "AIReply",
    "AIToolCall",
    "CALENDAR_TOOLS",
    "OpenAINotConfiguredError",
    "embed_text",
    "generate_reply",
    "get_async_openai",
    "get_openai",
    "require_async_openai",
    "transcribe",
]
