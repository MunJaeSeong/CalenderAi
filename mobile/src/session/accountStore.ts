import AsyncStorage from '@react-native-async-storage/async-storage';

/** 계정 창에서 고른 언어와 알림. 세션과 따로 두어 로그아웃 뒤에도 기기 설정을 남긴다. */
const PREFS_KEY = 'calenderai.account.prefs';
/** 계정 활동. 연동, 로그아웃, 비밀번호 변경처럼 계정 창에서 볼 기록이다. */
const HISTORY_KEY = 'calenderai.account.history';

export type AppLanguage = 'ko' | 'en';

export type AccountPrefs = {
  language: AppLanguage;
  notificationsEnabled: boolean;
};

export type UsageEntry = {
  id: string;
  title: string;
  at: string;
};

const DEFAULT_PREFS: AccountPrefs = {
  language: 'ko',
  notificationsEnabled: true,
};

function isLanguage(value: unknown): value is AppLanguage {
  return value === 'ko' || value === 'en';
}

/** 저장된 언어·알림을 읽는다. 없거나 깨졌으면 기본값을 쓴다. */
export async function loadAccountPrefs(): Promise<AccountPrefs> {
  try {
    const raw = await AsyncStorage.getItem(PREFS_KEY);
    if (raw === null) {
      return DEFAULT_PREFS;
    }

    const parsed = JSON.parse(raw) as { language?: unknown; notificationsEnabled?: unknown };
    return {
      language: isLanguage(parsed.language) ? parsed.language : DEFAULT_PREFS.language,
      notificationsEnabled:
        typeof parsed.notificationsEnabled === 'boolean'
          ? parsed.notificationsEnabled
          : DEFAULT_PREFS.notificationsEnabled,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

/** 언어 설정과 알림 받기를 기기에 남긴다. */
export async function saveAccountPrefs(prefs: AccountPrefs): Promise<void> {
  await AsyncStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
}

/** 최근 사용 내역을 최신 순으로 읽는다. */
export async function loadUsageHistory(): Promise<UsageEntry[]> {
  try {
    const raw = await AsyncStorage.getItem(HISTORY_KEY);
    if (raw === null) {
      return [];
    }

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.filter((item): item is UsageEntry => {
      if (item === null || typeof item !== 'object') {
        return false;
      }
      const entry = item as { id?: unknown; title?: unknown; at?: unknown };
      return typeof entry.id === 'string' && typeof entry.title === 'string' && typeof entry.at === 'string';
    });
  } catch {
    return [];
  }
}

/** 계정 활동 한 줄을 앞에 붙인다. 너무 길어지지 않도록 최근 40건만 남긴다. */
export async function recordUsage(title: string): Promise<void> {
  const history = await loadUsageHistory();
  const next: UsageEntry[] = [
    { id: `${Date.now()}`, title, at: new Date().toISOString() },
    ...history,
  ].slice(0, 40);
  await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(next));
}
