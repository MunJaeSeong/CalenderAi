import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import type { CalendarGateway } from '@/ai/calendarState';
import { shiftAnchor, startOfDay } from '@/lib/date';
import { loadLocalCalendar, saveLocalCalendar } from '@/store/localCalendar';
import { colors } from '@/theme';
import type { CalendarEvent, EventCategory, ViewMode } from '@/types';

type CalendarContextValue = {
  categories: EventCategory[];
  /** 카테고리 필터를 통과한 일정만. 모든 화면은 이 목록을 본다. */
  events: CalendarEvent[];
  /** 필터 이전의 전체 일정. 카테고리별 개수를 셀 때 쓴다. */
  allEvents: CalendarEvent[];
  enabledCategoryIds: string[];
  toggleCategory: (categoryId: string) => void;
  setAllCategories: (enabled: boolean) => void;

  selectedDate: Date;
  setSelectedDate: (date: Date) => void;

  /** 헤더와 좌측 패널이 같은 보기 모드를 공유한다. */
  mode: ViewMode;
  setMode: (mode: ViewMode) => void;
  anchor: Date;
  setAnchor: (date: Date) => void;
  shift: (direction: 1 | -1) => void;
  /** 기준일과 선택일을 함께 오늘로 되돌린다. */
  goToToday: () => void;
  /** 날짜를 고르면 선택일과 기준일이 함께 움직인다. */
  selectDate: (date: Date) => void;

  isPanelOpen: boolean;
  openPanel: () => void;
  closePanel: () => void;
  togglePanel: () => void;

  /** 기기에 저장된 일정을 읽기 전에는 도우미가 빈 저장소를 덮어쓰지 않게 막는다. */
  isCalendarReady: boolean;
  /** 일정 도우미가 서버 없이 이 기기의 일정을 읽고 바꾸게 하는 입구. */
  calendarGateway: CalendarGateway;
};

const CalendarContext = createContext<CalendarContextValue | null>(null);

/** 카테고리가 없는 일정을 필터에서 다루기 위한 가상 id. */
export const UNCATEGORIZED_ID = 'uncategorized';

export function CalendarProvider({ children }: { children: ReactNode }) {
  const [categories, setCategories] = useState<EventCategory[]>([]);
  const [allEvents, setAllEvents] = useState<CalendarEvent[]>([]);
  const [enabledCategoryIds, setEnabledCategoryIds] = useState<string[]>([UNCATEGORIZED_ID]);
  const [selectedDate, setSelectedDate] = useState<Date>(() => startOfDay(new Date()));
  const [mode, setMode] = useState<ViewMode>('month');
  const [anchor, setAnchor] = useState<Date>(() => startOfDay(new Date()));
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [isCalendarReady, setIsCalendarReady] = useState(false);
  const eventsRef = useRef<CalendarEvent[]>([]);
  const categoriesRef = useRef<EventCategory[]>([]);

  const calendarGateway = useMemo<CalendarGateway>(
    () => ({
      read: () => ({
        events: eventsRef.current,
        categories: categoriesRef.current,
      }),
      write: (next) => {
        const events = next.events.slice();
        const categories = next.categories.slice();
        eventsRef.current = events;
        categoriesRef.current = categories;
        setAllEvents(events);
        setCategories(categories);
        setEnabledCategoryIds((current) => {
          const valid = new Set([...categories.map((category) => category.id), UNCATEGORIZED_ID]);
          const kept = current.filter((id) => valid.has(id));
          const added = categories.map((category) => category.id).filter((id) => !kept.includes(id));
          return [...kept, ...added];
        });
      },
      reveal: (categoryId) => {
        const id = categoryId ?? UNCATEGORIZED_ID;
        setEnabledCategoryIds((current) => (current.includes(id) ? current : [...current, id]));
      },
    }),
    [],
  );

  // 서버 왕복 없이 이 기기에 남아 있는 일정을 먼저 복원한다.
  useEffect(() => {
    let cancelled = false;

    loadLocalCalendar().then((stored) => {
      if (cancelled) {
        return;
      }
      eventsRef.current = stored.events;
      categoriesRef.current = stored.categories;
      setAllEvents(stored.events);
      setCategories(stored.categories);
      setEnabledCategoryIds([...stored.categories.map((category) => category.id), UNCATEGORIZED_ID]);
      setIsCalendarReady(true);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!isCalendarReady) {
      return;
    }
    void saveLocalCalendar({ events: allEvents, categories });
  }, [isCalendarReady, allEvents, categories]);

  const shift = useCallback(
    (direction: 1 | -1) => setAnchor((current) => shiftAnchor(mode, current, direction)),
    [mode]
  );

  const goToToday = useCallback(() => {
    const today = startOfDay(new Date());
    setAnchor(today);
    setSelectedDate(today);
  }, []);

  const selectDate = useCallback((date: Date) => {
    setSelectedDate(date);
    setAnchor(date);
  }, []);

  const value = useMemo<CalendarContextValue>(() => {
    const enabled = new Set(enabledCategoryIds);

    return {
      categories,
      allEvents,
      events: allEvents.filter((event) => enabled.has(event.category_id ?? UNCATEGORIZED_ID)),
      enabledCategoryIds,
      toggleCategory: (categoryId) =>
        setEnabledCategoryIds((current) =>
          current.includes(categoryId)
            ? current.filter((id) => id !== categoryId)
            : [...current, categoryId]
        ),
      setAllCategories: (isEnabled) =>
        setEnabledCategoryIds(isEnabled ? [...categories.map((category) => category.id), UNCATEGORIZED_ID] : []),

      selectedDate,
      setSelectedDate,

      mode,
      setMode,
      anchor,
      setAnchor,
      shift,
      goToToday,
      selectDate,

      isPanelOpen,
      openPanel: () => setIsPanelOpen(true),
      closePanel: () => setIsPanelOpen(false),
      togglePanel: () => setIsPanelOpen((current) => !current),

      isCalendarReady,
      calendarGateway,
    };
  }, [
    categories,
    allEvents,
    enabledCategoryIds,
    selectedDate,
    mode,
    anchor,
    shift,
    goToToday,
    selectDate,
    isPanelOpen,
    isCalendarReady,
    calendarGateway,
  ]);

  return <CalendarContext.Provider value={value}>{children}</CalendarContext.Provider>;
}

export function useCalendar(): CalendarContextValue {
  const context = useContext(CalendarContext);
  if (context === null) {
    throw new Error('useCalendar must be used inside CalendarProvider');
  }
  return context;
}
