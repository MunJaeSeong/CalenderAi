import {
  createCategory,
  createEvent,
  deleteCategory,
  deleteEvent,
  parseStoredCalendar,
  selectEvents,
  updateEvent,
} from './calendarState';

function check(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

function same(actual: unknown, expected: unknown, message: string): void {
  if (actual !== expected) {
    throw new Error(`${message}: ${String(actual)} !== ${String(expected)}`);
  }
}

const empty = { events: [], categories: [] };

const created = createEvent(empty, {
  title: ' 팀 회의 ',
  description: null,
  startTime: '2026-11-17T15:00:00+09:00',
  endTime: '2026-11-17T16:00:00+09:00',
  location: '강남',
  categoryId: null,
});
same(created.ok, true, 'create');
if (!created.ok) {
  throw new Error('create failed');
}
same(created.data.title, '팀 회의', 'title');
same(created.data.start_time, '2026-11-17T06:00:00.000Z', 'start');

const invalidRange = createEvent(empty, {
  title: '거꾸로',
  description: null,
  startTime: '2026-11-17T16:00:00+09:00',
  endTime: '2026-11-17T15:00:00+09:00',
  location: null,
  categoryId: null,
});
same(invalidRange.ok, false, 'range');

const renamed = updateEvent(created.state, created.data.id, { title: '디자인 회의' });
same(renamed.ok, true, 'rename');
if (!renamed.ok) {
  throw new Error('update failed');
}
same(renamed.data.title, '디자인 회의', 'renamed title');

const missing = deleteEvent(renamed.state, '없는-id');
same(missing.ok, false, 'missing delete');

const removed = deleteEvent(renamed.state, created.data.id);
same(removed.ok, true, 'delete');
if (removed.ok) {
  same(removed.state.events.length, 0, 'deleted length');
}

const category = createCategory(empty, { name: '업무', color: null });
same(category.ok, true, 'category');
if (!category.ok) {
  throw new Error('category failed');
}
check(category.data.color.startsWith('#'), 'color');

const duplicate = createCategory(category.state, { name: '업무', color: '#112233' });
same(duplicate.ok, false, 'duplicate category');

const withEvent = createEvent(category.state, {
  title: '보고서',
  description: '초안',
  startTime: '2026-11-18T09:00:00+09:00',
  endTime: '2026-11-18T10:00:00+09:00',
  location: null,
  categoryId: category.data.id,
});
same(withEvent.ok, true, 'event with category');
if (!withEvent.ok) {
  throw new Error('event with category failed');
}

const cleared = deleteCategory(withEvent.state, category.data.id);
same(cleared.ok, true, 'delete category');
if (cleared.ok) {
  same(cleared.state.categories.length, 0, 'categories cleared');
  same(cleared.state.events[0]?.category_id, null, 'event uncategorized');
}

const listed = selectEvents(
  [
    {
      id: 'a',
      user_id: 'local',
      category_id: null,
      title: '치과',
      description: null,
      start_time: '2026-11-17T01:00:00.000Z',
      end_time: '2026-11-17T02:00:00.000Z',
      location: null,
    },
    {
      id: 'b',
      user_id: 'local',
      category_id: null,
      title: '운동',
      description: null,
      start_time: '2026-11-20T01:00:00.000Z',
      end_time: '2026-11-20T02:00:00.000Z',
      location: '헬스장',
    },
  ],
  { start: '2026-11-19T00:00:00+09:00', end: '2026-11-21T00:00:00+09:00', query: '헬스' },
);
same(listed.events.map((event) => event.id).join(','), 'b', 'filtered ids');

const stored = parseStoredCalendar({
  categories: [{ id: 'cat', user_id: 'local', name: '업무', color: '#000000' }],
  events: [
    {
      id: 'keep',
      user_id: 'local',
      category_id: 'missing',
      title: '남은 일정',
      description: null,
      start_time: '2026-11-17T00:00:00.000Z',
      end_time: '2026-11-17T01:00:00.000Z',
      location: null,
    },
    { id: 'bad' },
  ],
});
same(stored.events.length, 1, 'stored length');
same(stored.events[0]?.category_id, null, 'dangling category');
same(parseStoredCalendar(null).events.length, 0, 'empty stored');

console.log('calendar state checks passed');
