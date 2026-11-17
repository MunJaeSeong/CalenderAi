import { tool } from '@langchain/core/tools';
import { z } from 'zod';

import {
  createCategory,
  createEvent,
  deleteCategory,
  deleteEvent,
  formatInTimeZone,
  selectEvents,
  updateCategory,
  updateEvent,
  type CalendarGateway,
  type EventChanges,
  type LocalCalendarState,
} from '@/ai/calendarState';
import type { CalendarEvent, EventCategory } from '@/types';

const nullableText = z.string().nullable();

function asText(value: unknown): string {
  return typeof value === 'string' ? value : JSON.stringify(value);
}

function categoryName(categories: EventCategory[], categoryId: string | null): string {
  return categories.find((category) => category.id === categoryId)?.name ?? '미분류';
}

function serializeEvent(event: CalendarEvent, categories: EventCategory[], timeZone: string) {
  return {
    id: event.id,
    title: event.title,
    description: event.description,
    start_time: event.start_time,
    end_time: event.end_time,
    local_time: `${formatInTimeZone(event.start_time, timeZone)} – ${formatInTimeZone(event.end_time, timeZone)}`,
    location: event.location,
    category: categoryName(categories, event.category_id),
  };
}

function resolveCategory(
  state: LocalCalendarState,
  name: string | null,
  mode: 'create' | 'update',
): { ok: true; categoryId?: string | null } | { ok: false; error: string } {
  if (name === null) {
    return mode === 'create' ? { ok: true, categoryId: null } : { ok: true };
  }

  const trimmed = name.trim();
  if (trimmed.length === 0 || trimmed === '미분류') {
    return { ok: true, categoryId: null };
  }

  const found = state.categories.find((category) => category.name === trimmed);
  if (!found) {
    return {
      ok: false,
      error: `'${trimmed}' 카테고리가 없습니다. create_category로 만든 뒤 다시 시도하세요.`,
    };
  }
  return { ok: true, categoryId: found.id };
}

function commit<T>(
  gateway: CalendarGateway,
  result: { ok: true; state: LocalCalendarState; data: T } | { ok: false; error: string },
  categoryId: string | null | undefined,
): string {
  if (!result.ok) {
    return JSON.stringify(result);
  }
  gateway.write(result.state);
  if (categoryId !== undefined) {
    gateway.reveal(categoryId);
  }
  return JSON.stringify({ ok: true, data: result.data });
}

/** 모델이 호출할 도구. 실행은 이 기기의 일정 저장소에서만 일어난다. */
export function buildCalendarTools(gateway: CalendarGateway, timeZone: string) {
  const listEvents = tool(
    async ({ start_time, end_time, query }) => {
      const state = gateway.read();
      const selected = selectEvents(state.events, { start: start_time, end: end_time, query });
      return JSON.stringify({
        ok: true,
        truncated: selected.truncated,
        events: selected.events.map((event) => serializeEvent(event, state.categories, timeZone)),
      });
    },
    {
      name: 'list_events',
      description: '기간과 검색어로 이 기기의 일정을 조회한다. 제한이 없는 값은 null이다.',
      schema: z.object({
        start_time: nullableText.describe('조회 시작 ISO 8601. 시작 제한이 없으면 null'),
        end_time: nullableText.describe('조회 종료 ISO 8601. 종료 제한이 없으면 null'),
        query: nullableText.describe('제목, 설명, 장소에 포함된 검색어. 없으면 null'),
      }),
    },
  );

  const listCategories = tool(
    async () => {
      const { categories } = gateway.read();
      return JSON.stringify({
        ok: true,
        categories: categories.map((category) => ({
          id: category.id,
          name: category.name,
          color: category.color,
        })),
      });
    },
    {
      name: 'list_categories',
      description: '이 기기에 저장된 카테고리 목록을 조회한다.',
      schema: z.object({}),
    },
  );

  const createEventTool = tool(
    async ({ title, description, start_time, end_time, location, category_name }) => {
      const state = gateway.read();
      const category = resolveCategory(state, category_name, 'create');
      if (!category.ok) {
        return JSON.stringify(category);
      }
      const result = createEvent(state, {
        title,
        description,
        startTime: start_time,
        endTime: end_time,
        location,
        categoryId: category.categoryId ?? null,
      });
      if (!result.ok) {
        return JSON.stringify(result);
      }
      gateway.write(result.state);
      gateway.reveal(result.data.category_id);
      return JSON.stringify({
        ok: true,
        event: serializeEvent(result.data, result.state.categories, timeZone),
      });
    },
    {
      name: 'create_event',
      description: '새 일정을 만든다. 제목과 시작, 종료 시각이 분명할 때만 호출한다.',
      schema: z.object({
        title: z.string().describe('일정 제목'),
        description: nullableText.describe('상세 설명. 없으면 null'),
        start_time: z.string().describe('시작 시각 ISO 8601'),
        end_time: z.string().describe('종료 시각 ISO 8601'),
        location: nullableText.describe('장소. 없으면 null'),
        category_name: nullableText.describe('카테고리 이름. 미분류면 null'),
      }),
    },
  );

  const updateEventTool = tool(
    async ({ event_id, title, description, start_time, end_time, location, category_name }) => {
      const state = gateway.read();
      const changes: EventChanges = {};
      if (title !== null) {
        changes.title = title;
      }
      if (description !== null) {
        changes.description = description;
      }
      if (start_time !== null) {
        changes.startTime = start_time;
      }
      if (end_time !== null) {
        changes.endTime = end_time;
      }
      if (location !== null) {
        changes.location = location;
      }

      let revealId: string | null | undefined;
      if (category_name !== null) {
        const category = resolveCategory(state, category_name, 'update');
        if (!category.ok) {
          return JSON.stringify(category);
        }
        changes.categoryId = category.categoryId ?? null;
        revealId = changes.categoryId;
      }

      const result = updateEvent(state, event_id, changes);
      if (!result.ok) {
        return JSON.stringify(result);
      }
      gateway.write(result.state);
      gateway.reveal(revealId === undefined ? result.data.category_id : revealId);
      return JSON.stringify({
        ok: true,
        event: serializeEvent(result.data, result.state.categories, timeZone),
      });
    },
    {
      name: 'update_event',
      description: '기존 일정을 수정한다. 바꾸지 않는 항목은 null로 보낸다.',
      schema: z.object({
        event_id: z.string().describe('수정할 일정 id'),
        title: nullableText,
        description: nullableText.describe('새 설명. 지우려면 빈 문자열, 유지면 null'),
        start_time: nullableText,
        end_time: nullableText,
        location: nullableText.describe('새 장소. 지우려면 빈 문자열, 유지면 null'),
        category_name: nullableText.describe('새 카테고리 이름. 미분류로 바꾸려면 "미분류", 유지면 null'),
      }),
    },
  );

  const deleteEventTool = tool(
    async ({ event_id }) => commit(gateway, deleteEvent(gateway.read(), event_id), undefined),
    {
      name: 'delete_event',
      description: '일정 하나를 삭제한다. id가 확실할 때만 호출한다.',
      schema: z.object({
        event_id: z.string().describe('삭제할 일정 id'),
      }),
    },
  );

  const createCategoryTool = tool(
    async ({ name, color }) => {
      const result = createCategory(gateway.read(), { name, color });
      if (!result.ok) {
        return JSON.stringify(result);
      }
      gateway.write(result.state);
      gateway.reveal(result.data.id);
      return JSON.stringify({ ok: true, category: result.data });
    },
    {
      name: 'create_category',
      description: '카테고리를 만든다. 색을 지정하지 않으면 null을 보낸다.',
      schema: z.object({
        name: z.string().describe('카테고리 이름'),
        color: nullableText.describe('#RRGGBB 색. 자동이면 null'),
      }),
    },
  );

  const updateCategoryTool = tool(
    async ({ category_id, name, color }) => {
      const changes: { name?: string; color?: string } = {};
      if (name !== null) {
        changes.name = name;
      }
      if (color !== null) {
        changes.color = color;
      }
      return commit(gateway, updateCategory(gateway.read(), category_id, changes), category_id);
    },
    {
      name: 'update_category',
      description: '카테고리 이름이나 색을 수정한다. 유지할 값은 null이다.',
      schema: z.object({
        category_id: z.string(),
        name: nullableText,
        color: nullableText.describe('#RRGGBB. 유지면 null'),
      }),
    },
  );

  const deleteCategoryTool = tool(
    async ({ category_id }) => {
      const result = deleteCategory(gateway.read(), category_id);
      if (!result.ok) {
        return JSON.stringify(result);
      }
      gateway.write(result.state);
      gateway.reveal(null);
      return JSON.stringify({
        ok: true,
        data: result.data,
        note: '이 카테고리의 일정은 미분류로 남겼습니다.',
      });
    },
    {
      name: 'delete_category',
      description: '카테고리를 삭제한다. 그 카테고리의 일정은 미분류로 남는다.',
      schema: z.object({
        category_id: z.string(),
      }),
    },
  );

  return [
    listEvents,
    listCategories,
    createEventTool,
    updateEventTool,
    deleteEventTool,
    createCategoryTool,
    updateCategoryTool,
    deleteCategoryTool,
  ];
}

export function toolResultText(value: unknown): string {
  return asText(value);
}
