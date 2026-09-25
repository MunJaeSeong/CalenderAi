"""OpenAI 클라이언트 생성을 담당하는 모듈."""

from functools import lru_cache

from app.config import settings

try:
    from openai import AsyncOpenAI, OpenAI
except ImportError:  # pragma: no cover - openai 미설치 환경 대비
    AsyncOpenAI = None  # type: ignore[misc, assignment]
    OpenAI = None  # type: ignore[misc, assignment]


class OpenAINotConfiguredError(RuntimeError):
    """OPENAI_API_KEY가 없거나 openai 패키지가 설치되지 않았을 때 발생한다."""


@lru_cache(maxsize=1)
def get_openai() -> "OpenAI | None":
    """동기 OpenAI 클라이언트를 만든다. 설정이 없으면 None을 돌려준다."""
    if OpenAI is None or not settings.openai_enabled:
        return None
    return OpenAI(
        api_key=settings.openai_api_key,
        timeout=settings.openai_timeout_seconds,
    )


@lru_cache(maxsize=1)
def get_async_openai() -> "AsyncOpenAI | None":
    """비동기 OpenAI 클라이언트를 만든다. 설정이 없으면 None을 돌려준다."""
    if AsyncOpenAI is None or not settings.openai_enabled:
        return None
    return AsyncOpenAI(
        api_key=settings.openai_api_key,
        timeout=settings.openai_timeout_seconds,
    )


def require_async_openai() -> "AsyncOpenAI":
    """비동기 클라이언트를 반드시 얻는다. 설정이 없으면 예외를 던진다."""
    client = get_async_openai()
    if client is None:
        raise OpenAINotConfiguredError(
            "OpenAI is not configured. Install the `openai` package and set "
            "OPENAI_API_KEY in backend/.env."
        )
    return client
