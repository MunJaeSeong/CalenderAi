"""OpenAI 연동 모듈.

일정 도우미는 모바일 앱 안의 LangChain에서 실행한다. 이 패키지를 요청 경로에
붙이지 않는다. 다수 사용자가 서버를 거쳐 모델을 호출하면 그 서버가 병목이 된다.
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
