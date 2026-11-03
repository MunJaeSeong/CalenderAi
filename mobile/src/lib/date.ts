import type { CalendarEvent, ViewMode } from '@/types';

export const WEEKDAY_LABELS = ['일', '월', '화', '수', '목', '금', '토'] as const;

export function startOfDay(value: Date): Date {
  return new Date(value.getFullYear(), value.getMonth(), value.getDate());
}

export function addDays(value: Date, amount: number): Date {
  const next = new Date(value);
  next.setDate(next.getDate() + amount);
  return next;
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/** 일요일이 주의 첫날. 월간 그리드와 주간 보기가 같은 기준을 쓴다. */
export function startOfWeek(value: Date): Date {
  const day = startOfDay(value);
  return addDays(day, -day.getDay());
}

export function getWeekDays(anchor: Date): Date[] {
  const start = startOfWeek(anchor);
  return Array.from({ length: 7 }, (_, index) => addDays(start, index));
}

/** 해당 월을 일요일부터 채운 6주(42칸) 그리드. */
export function getMonthGrid(anchor: Date): Date[] {
  const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  const start = startOfWeek(first);
  return Array.from({ length: 42 }, (_, index) => addDays(start, index));
}

export function getRange(mode: ViewMode, anchor: Date): { start: Date; end: Date } {
  if (mode === 'week') {
    const start = startOfWeek(anchor);
    return { start, end: addDays(start, 7) };
  }

  if (mode === 'month') {
    const start = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
    const end = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 1);
    return { start, end };
  }

  const start = new Date(anchor.getFullYear(), 0, 1);
  const end = new Date(anchor.getFullYear() + 1, 0, 1);
  return { start, end };
}

export function shiftAnchor(mode: ViewMode, current: Date, direction: 1 | -1): Date {
  if (mode === 'week') {
    return startOfDay(addDays(current, direction * 7));
  }

  if (mode === 'month') {
    return new Date(current.getFullYear(), current.getMonth() + direction, 1);
  }

  return new Date(current.getFullYear() + direction, 0, 1);
}

export function formatRangeTitle(mode: ViewMode, anchor: Date): string {
  if (mode === 'year') {
    return `${anchor.getFullYear()}년`;
  }

  if (mode === 'month') {
    return `${anchor.getFullYear()}년 ${anchor.getMonth() + 1}월`;
  }

  const days = getWeekDays(anchor);
  const first = days[0];
  const last = days[6];
  if (first.getMonth() === last.getMonth()) {
    return `${first.getMonth() + 1}월 ${first.getDate()}일 – ${last.getDate()}일`;
  }
  return `${first.getMonth() + 1}월 ${first.getDate()}일 – ${last.getMonth() + 1}월 ${last.getDate()}일`;
}

export function formatTime(iso: string): string {
  const date = new Date(iso);
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

function overlapsDay(event: CalendarEvent, day: Date): boolean {
  const start = startOfDay(day).getTime();
  const end = start + 24 * 60 * 60 * 1000;
  const eventStart = new Date(event.start_time).getTime();
  const eventEnd = new Date(event.end_time).getTime();
  return eventStart < end && eventEnd > start;
}

export function eventOccursOn(event: CalendarEvent, day: Date): boolean {
  return overlapsDay(event, day);
}

export function eventsOnDay(events: CalendarEvent[], day: Date): CalendarEvent[] {
  return events.filter((event) => overlapsDay(event, day));
}

export function eventsInRange(
  events: CalendarEvent[],
  range: { start: Date; end: Date }
): CalendarEvent[] {
  const start = range.start.getTime();
  const end = range.end.getTime();
  return events.filter((event) => {
    const eventStart = new Date(event.start_time).getTime();
    const eventEnd = new Date(event.end_time).getTime();
    return eventStart < end && eventEnd > start;
  });
}
