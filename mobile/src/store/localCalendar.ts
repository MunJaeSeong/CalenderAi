import AsyncStorage from '@react-native-async-storage/async-storage';

import { parseStoredCalendar, type LocalCalendarState } from '@/ai/calendarState';

const STORAGE_KEY = 'calenderai.local.calendar';

/** 서버를 거치지 않고 이 기기에 남겨 둔 일정과 카테고리를 읽는다. */
export async function loadLocalCalendar(): Promise<LocalCalendarState> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      return { events: [], categories: [] };
    }
    return parseStoredCalendar(JSON.parse(raw) as unknown);
  } catch {
    return { events: [], categories: [] };
  }
}

export async function saveLocalCalendar(state: LocalCalendarState): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}
