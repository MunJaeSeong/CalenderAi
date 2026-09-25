"""Responses API에 넘길 함수 도구(tool) 스키마 정의.

여기서는 스키마만 선언한다. 실제 실행 로직은 아직 연결하지 않았고,
추후 `app.crud`의 일정 CRUD 함수에 바인딩할 예정이다.
"""

from typing import Any

_ISO_DATETIME = {
    "type": "string",
    "description": "ISO 8601 UTC 시각 (예: 2026-03-01T09:00:00Z)",
}

LIST_EVENTS_TOOL: dict[str, Any] = {
    "type": "function",
    "name": "list_events",
    "description": "주어진 기간에 속한 사용자의 일정 목록을 조회한다.",
    "parameters": {
        "type": "object",
        "properties": {
            "start_time": _ISO_DATETIME | {"description": "조회 시작 시각 (ISO 8601 UTC)"},
            "end_time": _ISO_DATETIME | {"description": "조회 종료 시각 (ISO 8601 UTC)"},
        },
        "required": ["start_time", "end_time"],
        "additionalProperties": False,
    },
}

CREATE_EVENT_TOOL: dict[str, Any] = {
    "type": "function",
    "name": "create_event",
    "description": "새 일정을 만든다. 제목과 시작/종료 시각이 반드시 필요하다.",
    "parameters": {
        "type": "object",
        "properties": {
            "title": {"type": "string", "description": "일정 제목"},
            "description": {"type": ["string", "null"], "description": "상세 설명"},
            "start_time": _ISO_DATETIME,
            "end_time": _ISO_DATETIME,
            "location": {"type": ["string", "null"], "description": "장소"},
            "category_id": {"type": ["string", "null"], "description": "카테고리 UUID"},
        },
        "required": ["title", "description", "start_time", "end_time", "location", "category_id"],
        "additionalProperties": False,
    },
}

UPDATE_EVENT_TOOL: dict[str, Any] = {
    "type": "function",
    "name": "update_event",
    "description": "기존 일정을 수정한다. 바꾸지 않을 값은 null로 보낸다.",
    "parameters": {
        "type": "object",
        "properties": {
            "event_id": {"type": "string", "description": "수정할 일정의 UUID"},
            "title": {"type": ["string", "null"]},
            "description": {"type": ["string", "null"]},
            "start_time": {"type": ["string", "null"], "description": "ISO 8601 UTC 시각"},
            "end_time": {"type": ["string", "null"], "description": "ISO 8601 UTC 시각"},
            "location": {"type": ["string", "null"]},
            "category_id": {"type": ["string", "null"]},
        },
        "required": [
            "event_id",
            "title",
            "description",
            "start_time",
            "end_time",
            "location",
            "category_id",
        ],
        "additionalProperties": False,
    },
}

DELETE_EVENT_TOOL: dict[str, Any] = {
    "type": "function",
    "name": "delete_event",
    "description": "일정을 삭제한다. 삭제는 되돌릴 수 없으므로 확실할 때만 호출한다.",
    "parameters": {
        "type": "object",
        "properties": {
            "event_id": {"type": "string", "description": "삭제할 일정의 UUID"},
        },
        "required": ["event_id"],
        "additionalProperties": False,
    },
}

CALENDAR_TOOLS: list[dict[str, Any]] = [
    LIST_EVENTS_TOOL,
    CREATE_EVENT_TOOL,
    UPDATE_EVENT_TOOL,
    DELETE_EVENT_TOOL,
]
