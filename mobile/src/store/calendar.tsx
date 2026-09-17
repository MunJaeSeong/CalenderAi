import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

import { shiftAnchor, startOfDay } from '@/lib/date';
import { mockCategories, mockEvents } from '@/mocks/events';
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
};

const CalendarContext = createContext<CalendarContextValue | null>(null);

/** 카테고리가 없는 일정을 필터에서 다루기 위한 가상 id. */
export const UNCATEGORIZED_ID = 'uncategorized';

const ALL_FILTER_IDS = [...mockCategories.map((category) => category.id), UNCATEGORIZED_ID];

export function CalendarProvider({ children }: { children: ReactNode }) {
  const [enabledCategoryIds, setEnabledCategoryIds] = useState<string[]>(ALL_FILTER_IDS);
  const [selectedDate, setSelectedDate] = useState<Date>(() => startOfDay(new Date()));
  const [mode, setMode] = useState<ViewMode>('month');
  const [anchor, setAnchor] = useState<Date>(() => startOfDay(new Date()));
  const [isPanelOpen, setIsPanelOpen] = useState(false);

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
      categories: mockCategories,
      allEvents: mockEvents,
      events: mockEvents.filter((event) => enabled.has(event.category_id ?? UNCATEGORIZED_ID)),
      enabledCategoryIds,
      toggleCategory: (categoryId) =>
        setEnabledCategoryIds((current) =>
          current.includes(categoryId)
            ? current.filter((id) => id !== categoryId)
            : [...current, categoryId]
        ),
      setAllCategories: (isEnabled) => setEnabledCategoryIds(isEnabled ? ALL_FILTER_IDS : []),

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
    };
  }, [enabledCategoryIds, selectedDate, mode, anchor, shift, goToToday, selectDate, isPanelOpen]);

  return <CalendarContext.Provider value={value}>{children}</CalendarContext.Provider>;
}

export function useCalendar(): CalendarContextValue {
  const context = useContext(CalendarContext);
  if (context === null) {
    throw new Error('useCalendar must be used inside CalendarProvider');
  }
  return context;
}
