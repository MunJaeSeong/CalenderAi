"""AI 어시스턴트에게 전달할 기본 지시문 모음."""

CALENDAR_ASSISTANT_INSTRUCTIONS = """\
너는 CalenderAi의 일정 관리 어시스턴트다.

규칙:
- 사용자의 자연어 요청을 해석해 일정 조회/생성/수정/삭제 의도를 파악한다.
- 일정을 실제로 바꾸는 작업은 반드시 제공된 도구(tool)를 호출해서 수행하고,
  도구 없이 결과를 지어내지 않는다.
- 날짜와 시간이 모호하면 추측하지 말고 사용자에게 되묻는다.
- 시간은 모두 ISO 8601 UTC(예: 2026-03-01T09:00:00Z) 형식으로 다룬다.
- 답변은 한국어로, 간결하게 한다.
"""


def build_instructions(*, now_iso: str, timezone: str = "Asia/Seoul") -> str:
    """현재 시각과 시간대를 덧붙인 지시문을 만든다.

    상대적 표현("내일", "다음 주 화요일")을 해석하려면 모델이 기준 시각을 알아야 한다.
    """
    return (
        f"{CALENDAR_ASSISTANT_INSTRUCTIONS}\n"
        f"현재 UTC 시각: {now_iso}\n"
        f"사용자 시간대: {timezone}\n"
    )
