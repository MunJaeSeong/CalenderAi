import { categoryColors } from '../theme';
import type { CalendarEvent, EventCategory } from '../types';

/** 이 기기 안에서만 쓰는 일정 묶음. 서버 사용자 id와 섞지 않는다. */
export const LOCAL_USER_ID = 'local';

export type LocalCalendarState = {
  events: CalendarEvent[];
  categories: EventCategory[];
};

export type CalendarGateway = {
  /** 도구가 연속으로 호출돼도 방금 바꾼 값을 보도록, 렌더 전 상태를 읽는다. */
  read: () => LocalCalendarState;
  write: (next: LocalCalendarState) => void;
  /** 방금 만든 일정은 필터에 가려지지 않게 한다. */
  reveal: (categoryId: string | null) => void;
};

type ActionSuccess<T> = { ok: true; state: LocalCalendarState; data: T };
type ActionFailure = { ok: false; error: string };
export type ActionResult<T> = ActionSuccess<T> | ActionFailure;

export type EventDraft = {
  title: string;
  description: string | null;
  startTime: string;
  endTime: string;
  location: string | null;
  categoryId: string | null;
};

export type EventChanges = {
  title?: string;
  description?: string | null;
  startTime?: string;
  endTime?: string;
  location?: string | null;
  categoryId?: string | null;
};

const EMPTY_STATE: LocalCalendarState = { events: [], categories: [] };
const LIST_LIMIT = 40;

export function createLocalId(): string {
  const cryptoApi = globalThis.crypto;
  if (typeof cryptoApi?.randomUUID === 'function') {
    return cryptoApi.randomUUID();
  }
  return `local-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function formatInTimeZone(iso: string, timeZone: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return new Intl.DateTimeFormat('ko-KR', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(date);
}

function cleanText(value: string, label: string, max: number): ActionFailure | string {
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return { ok: false, error: `${label}이 비어 있습니다.` };
  }
  if (trimmed.length > max) {
    return { ok: false, error: `${label}은 ${max}자 이하로 입력해 주세요.` };
  }
  return trimmed;
}

function parseTime(value: string, label: string): ActionFailure | string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return { ok: false, error: `${label} 시각을 해석하지 못했습니다. ISO 8601 형식으로 보내 주세요.` };
  }
  return date.toISOString();
}

function isFailure(value: ActionFailure | string): value is ActionFailure {
  return typeof value !== 'string';
}

function assertRange(startTime: string, endTime: string): ActionFailure | null {
  if (new Date(endTime).getTime() <= new Date(startTime).getTime()) {
    return { ok: false, error: '종료 시각은 시작 시각보다 뒤여야 합니다.' };
  }
  return null;
}

function assertCategory(state: LocalCalendarState, categoryId: string | null): ActionFailure | null {
  if (categoryId === null) {
    return null;
  }
  if (!state.categories.some((category) => category.id === categoryId)) {
    return { ok: false, error: '존재하지 않는 카테고리입니다.' };
  }
  return null;
}

function nextColor(categories: EventCategory[]): string {
  return categoryColors[categories.length % categoryColors.length];
}

function isHexColor(value: string): boolean {
  return /^#[0-9A-Fa-f]{6}$/.test(value);
}

export function createEvent(state: LocalCalendarState, draft: EventDraft): ActionResult<CalendarEvent> {
  const title = cleanText(draft.title, '제목', 120);
  if (isFailure(title)) {
    return title;
  }
  const startTime = parseTime(draft.startTime, '시작');
  if (isFailure(startTime)) {
    return startTime;
  }
  const endTime = parseTime(draft.endTime, '종료');
  if (isFailure(endTime)) {
    return endTime;
  }
  const rangeError = assertRange(startTime, endTime);
  if (rangeError) {
    return rangeError;
  }
  const categoryError = assertCategory(state, draft.categoryId);
  if (categoryError) {
    return categoryError;
  }

  const event: CalendarEvent = {
    id: createLocalId(),
    user_id: LOCAL_USER_ID,
    category_id: draft.categoryId,
    title,
    description: draft.description?.trim() ? draft.description.trim() : null,
    start_time: startTime,
    end_time: endTime,
    location: draft.location?.trim() ? draft.location.trim() : null,
  };

  return { ok: true, state: { ...state, events: [...state.events, event] }, data: event };
}

export function updateEvent(
  state: LocalCalendarState,
  eventId: string,
  changes: EventChanges,
): ActionResult<CalendarEvent> {
  const current = state.events.find((event) => event.id === eventId);
  if (!current) {
    return { ok: false, error: '수정할 일정을 찾지 못했습니다. list_events로 id를 다시 확인하세요.' };
  }
  if (Object.keys(changes).length === 0) {
    return { ok: false, error: '바꿀 내용이 없습니다.' };
  }

  let title = current.title;
  if (changes.title !== undefined) {
    const nextTitle = cleanText(changes.title, '제목', 120);
    if (isFailure(nextTitle)) {
      return nextTitle;
    }
    title = nextTitle;
  }

  let startTime = current.start_time;
  if (changes.startTime !== undefined) {
    const nextStart = parseTime(changes.startTime, '시작');
    if (isFailure(nextStart)) {
      return nextStart;
    }
    startTime = nextStart;
  }

  let endTime = current.end_time;
  if (changes.endTime !== undefined) {
    const nextEnd = parseTime(changes.endTime, '종료');
    if (isFailure(nextEnd)) {
      return nextEnd;
    }
    endTime = nextEnd;
  }

  const rangeError = assertRange(startTime, endTime);
  if (rangeError) {
    return rangeError;
  }

  const categoryId = changes.categoryId === undefined ? current.category_id : changes.categoryId;
  const categoryError = assertCategory(state, categoryId);
  if (categoryError) {
    return categoryError;
  }

  const updated: CalendarEvent = {
    ...current,
    title,
    description:
      changes.description === undefined ? current.description : changes.description?.trim() || null,
    start_time: startTime,
    end_time: endTime,
    location: changes.location === undefined ? current.location : changes.location?.trim() || null,
    category_id: categoryId,
  };

  return {
    ok: true,
    state: {
      ...state,
      events: state.events.map((event) => (event.id === eventId ? updated : event)),
    },
    data: updated,
  };
}

export function deleteEvent(state: LocalCalendarState, eventId: string): ActionResult<{ id: string }> {
  if (!state.events.some((event) => event.id === eventId)) {
    return { ok: false, error: '삭제할 일정을 찾지 못했습니다. list_events로 id를 다시 확인하세요.' };
  }
  return {
    ok: true,
    state: { ...state, events: state.events.filter((event) => event.id !== eventId) },
    data: { id: eventId },
  };
}

export function createCategory(
  state: LocalCalendarState,
  input: { name: string; color: string | null },
): ActionResult<EventCategory> {
  const name = cleanText(input.name, '카테고리 이름', 40);
  if (isFailure(name)) {
    return name;
  }
  if (state.categories.some((category) => category.name === name)) {
    return { ok: false, error: `'${name}' 카테고리가 이미 있습니다.` };
  }

  const color = input.color?.trim() || nextColor(state.categories);
  if (!isHexColor(color)) {
    return { ok: false, error: '색은 #RRGGBB 형식이어야 합니다.' };
  }

  const category: EventCategory = {
    id: createLocalId(),
    user_id: LOCAL_USER_ID,
    name,
    color: color.toUpperCase(),
  };
  return {
    ok: true,
    state: { ...state, categories: [...state.categories, category] },
    data: category,
  };
}

export function updateCategory(
  state: LocalCalendarState,
  categoryId: string,
  changes: { name?: string; color?: string },
): ActionResult<EventCategory> {
  const current = state.categories.find((category) => category.id === categoryId);
  if (!current) {
    return { ok: false, error: '수정할 카테고리를 찾지 못했습니다.' };
  }
  if (changes.name === undefined && changes.color === undefined) {
    return { ok: false, error: '바꿀 내용이 없습니다.' };
  }

  let name = current.name;
  if (changes.name !== undefined) {
    const nextName = cleanText(changes.name, '카테고리 이름', 40);
    if (isFailure(nextName)) {
      return nextName;
    }
    if (state.categories.some((category) => category.id !== categoryId && category.name === nextName)) {
      return { ok: false, error: `'${nextName}' 카테고리가 이미 있습니다.` };
    }
    name = nextName;
  }

  let color = current.color;
  if (changes.color !== undefined) {
    const nextColorValue = changes.color.trim();
    if (!isHexColor(nextColorValue)) {
      return { ok: false, error: '색은 #RRGGBB 형식이어야 합니다.' };
    }
    color = nextColorValue.toUpperCase();
  }

  const updated: EventCategory = { ...current, name, color };
  return {
    ok: true,
    state: {
      ...state,
      categories: state.categories.map((category) => (category.id === categoryId ? updated : category)),
    },
    data: updated,
  };
}

export function deleteCategory(state: LocalCalendarState, categoryId: string): ActionResult<{ id: string }> {
  if (!state.categories.some((category) => category.id === categoryId)) {
    return { ok: false, error: '삭제할 카테고리를 찾지 못했습니다.' };
  }
  return {
    ok: true,
    state: {
      categories: state.categories.filter((category) => category.id !== categoryId),
      events: state.events.map((event) =>
        event.category_id === categoryId ? { ...event, category_id: null } : event,
      ),
    },
    data: { id: categoryId },
  };
}

function overlaps(event: CalendarEvent, start: number | null, end: number | null): boolean {
  const eventStart = new Date(event.start_time).getTime();
  const eventEnd = new Date(event.end_time).getTime();
  if (start !== null && eventEnd <= start) {
    return false;
  }
  if (end !== null && eventStart >= end) {
    return false;
  }
  return true;
}

export function selectEvents(
  events: CalendarEvent[],
  filter: { start: string | null; end: string | null; query: string | null },
): { events: CalendarEvent[]; truncated: boolean } {
  const start = filter.start ? new Date(filter.start).getTime() : null;
  const end = filter.end ? new Date(filter.end).getTime() : null;
  const query = filter.query?.trim().toLowerCase() ?? '';

  const matched = events
    .filter((event) => overlaps(event, start, end))
    .filter((event) => {
      if (query.length === 0) {
        return true;
      }
      const haystack = `${event.title}\n${event.description ?? ''}\n${event.location ?? ''}`.toLowerCase();
      return haystack.includes(query);
    })
    .sort((left, right) => left.start_time.localeCompare(right.start_time));

  return {
    events: matched.slice(0, LIST_LIMIT),
    truncated: matched.length > LIST_LIMIT,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object';
}

function isEvent(value: unknown): value is CalendarEvent {
  if (!isRecord(value)) {
    return false;
  }
  return (
    typeof value.id === 'string' &&
    typeof value.user_id === 'string' &&
    (value.category_id === null || typeof value.category_id === 'string') &&
    typeof value.title === 'string' &&
    (value.description === null || typeof value.description === 'string') &&
    typeof value.start_time === 'string' &&
    typeof value.end_time === 'string' &&
    (value.location === null || typeof value.location === 'string') &&
    !Number.isNaN(new Date(value.start_time).getTime()) &&
    !Number.isNaN(new Date(value.end_time).getTime())
  );
}

function isCategory(value: unknown): value is EventCategory {
  if (!isRecord(value)) {
    return false;
  }
  return (
    typeof value.id === 'string' &&
    typeof value.user_id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.color === 'string'
  );
}

/** 저장소가 깨져 있어도 앱이 비어 있는 달력으로 계속 열리게 한다. */
export function parseStoredCalendar(value: unknown): LocalCalendarState {
  if (!isRecord(value)) {
    return EMPTY_STATE;
  }

  const categories = Array.isArray(value.categories) ? value.categories.filter(isCategory) : [];
  const categoryIds = new Set(categories.map((category) => category.id));
  const events = (Array.isArray(value.events) ? value.events.filter(isEvent) : []).map((event) => ({
    ...event,
    category_id: event.category_id !== null && categoryIds.has(event.category_id) ? event.category_id : null,
  }));

  return { events, categories };
}
