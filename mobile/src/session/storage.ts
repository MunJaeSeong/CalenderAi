import AsyncStorage from '@react-native-async-storage/async-storage';

import { repairUtf8Mojibake } from '@/session/authApi';

/** 첫 진입에서 고른 시작 방법을 기기에 남기는 키. */
const STORAGE_KEY = 'calenderai.entry.session';

/**
 * 소개를 마치고 앱에 들어온 상태.
 * guest는 계정 없이 들어온 경우, email은 이 기기에 이메일을 연동한 경우.
 */
export type EntrySession =
  | { kind: 'guest' }
  | { kind: 'email'; email: string; name: string | null; password: string | null };

/** 저장소에서 읽은 값을 세션으로 맞춘다. 예전 기록에는 비밀번호가 없을 수 있다. */
function toEntrySession(value: unknown): EntrySession | null {
  if (value === null || typeof value !== 'object') {
    return null;
  }

  const record = value as { kind?: unknown; email?: unknown; name?: unknown; password?: unknown };

  // 게스트는 종류만 맞으면 된다.
  if (record.kind === 'guest') {
    return { kind: 'guest' };
  }

  // 이메일 연동은 주소가 문자열일 때만 유효하다.
  if (record.kind === 'email' && typeof record.email === 'string') {
    if (record.name !== undefined && record.name !== null && typeof record.name !== 'string') {
      return null;
    }

    return {
      kind: 'email',
      email: record.email,
      name: typeof record.name === 'string' ? repairedName(record.name) : null,
      password: typeof record.password === 'string' && record.password.length > 0 ? record.password : null,
    };
  }

  return null;
}

/** 빈 문자열은 이름 없음으로 두고, 인코딩이 깨진 한글만 되돌린다. */
function repairedName(value: string): string | null {
  const repaired = repairUtf8Mojibake(value).trim();
  return repaired.length > 0 ? repaired : null;
}

/** 저장된 시작 방법을 읽는다. 없거나 깨진 값이면 null. */
export async function loadEntrySession(): Promise<EntrySession | null> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      return null;
    }

    const parsed: unknown = JSON.parse(raw);
    const session = toEntrySession(parsed);
    const savedName =
      parsed !== null && typeof parsed === 'object' && 'name' in parsed && typeof parsed.name === 'string'
        ? parsed.name
        : null;
    // 이미 깨진 채로 저장된 이름은 고친 값으로 다시 남긴다.
    if (session?.kind === 'email' && savedName !== null && session.name !== savedName) {
      await saveEntrySession(session);
    }
    return session;
  } catch {
    // 저장소를 못 읽으면 소개 화면을 다시 보여 앱 진입이 막히지 않게 한다.
    return null;
  }
}

/** 게스트 또는 이메일 연동 결과를 저장해 다음 실행에서는 소개를 건너뛴다. */
export async function saveEntrySession(session: EntrySession): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(session));
}
