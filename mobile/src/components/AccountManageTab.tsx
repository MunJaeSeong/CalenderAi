import { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  loadAccountPrefs,
  loadUsageHistory,
  recordUsage,
  saveAccountPrefs,
  type AccountPrefs,
  type AppLanguage,
  type UsageEntry,
} from '@/session/accountStore';
import { useSession } from '@/session/SessionProvider';
import { colors } from '@/theme';

/** 계정 관리 창 안의 화면. 메뉴에서 고르면 해당 내용으로 바뀐다. */
type AccountPage = 'menu' | 'settings' | 'privacy' | 'language' | 'password' | 'history' | 'about';

const LANGUAGE_OPTIONS: { value: AppLanguage; label: string }[] = [
  { value: 'ko', label: '한국어' },
  { value: 'en', label: 'English' },
];

/** 사용 내역의 시각을 계정 창에서 읽기 쉬운 형태로 바꾼다. */
function formatWhen(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }

  const month = date.getMonth() + 1;
  const day = date.getDate();
  const hour = `${date.getHours()}`.padStart(2, '0');
  const minute = `${date.getMinutes()}`.padStart(2, '0');
  return `${date.getFullYear()}.${month}.${day} ${hour}:${minute}`;
}

/**
 * 로그인된 계정의 계정 관리 창.
 * 설정, 개인정보처리방침, 언어, 비밀번호, 사용 내역을 이 화면 안에서 연다.
 */
export function AccountManageTab() {
  const { session, updateLinkedAccount, closeAccountTab } = useSession();
  const linked = session?.kind === 'email' ? session : null;

  const [page, setPage] = useState<AccountPage>('menu');
  const [prefs, setPrefs] = useState<AccountPrefs>({ language: 'ko', notificationsEnabled: true });
  const [history, setHistory] = useState<UsageEntry[]>([]);
  const [name, setName] = useState(linked?.name ?? '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [nextPassword, setNextPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  // 창을 열 때 기기에 남긴 언어, 알림, 사용 내역을 불러온다.
  useEffect(() => {
    let cancelled = false;

    Promise.all([loadAccountPrefs(), loadUsageHistory()]).then(([savedPrefs, savedHistory]) => {
      if (cancelled) {
        return;
      }
      setPrefs(savedPrefs);
      setHistory(savedHistory);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const languageLabel = LANGUAGE_OPTIONS.find((option) => option.value === prefs.language)?.label ?? '한국어';

  const openPage = (next: AccountPage) => {
    setMessage(null);
    setError(null);
    setPage(next);
  };

  /** 표시 이름을 계정에 반영한다. */
  const saveName = async () => {
    if (pending) {
      return;
    }

    setPending(true);
    setError(null);
    try {
      await updateLinkedAccount({ name });
      await recordUsage('표시 이름 변경');
      setHistory(await loadUsageHistory());
      setMessage('이름을 저장했습니다.');
    } catch {
      setError('이름을 저장하지 못했습니다.');
    } finally {
      setPending(false);
    }
  };

  /** 알림 받기를 켜고 끄면 바로 기기에 남긴다. */
  const toggleNotifications = async (enabled: boolean) => {
    const next = { ...prefs, notificationsEnabled: enabled };
    setPrefs(next);
    try {
      await saveAccountPrefs(next);
    } catch {
      setPrefs(prefs);
      setError('알림 설정을 저장하지 못했습니다.');
    }
  };

  /** 고른 언어를 기기에 남긴다. */
  const selectLanguage = async (language: AppLanguage) => {
    const next = { ...prefs, language };
    setPrefs(next);
    setError(null);
    try {
      await saveAccountPrefs(next);
      await recordUsage(`언어 변경: ${language === 'ko' ? '한국어' : 'English'}`);
      setHistory(await loadUsageHistory());
      setMessage('언어를 저장했습니다.');
    } catch {
      setError('언어를 저장하지 못했습니다.');
    }
  };

  /** 현재 비밀번호를 확인한 뒤 새 비밀번호로 바꾼다. */
  const changePassword = async () => {
    if (pending || linked === null) {
      return;
    }

    if (linked.password !== null && currentPassword !== linked.password) {
      setError('현재 비밀번호가 맞지 않습니다.');
      setMessage(null);
      return;
    }

    if (nextPassword.length < 6) {
      setError('새 비밀번호는 6자 이상이어야 합니다.');
      setMessage(null);
      return;
    }

    if (nextPassword !== confirmPassword) {
      setError('새 비밀번호가 서로 다릅니다.');
      setMessage(null);
      return;
    }

    setPending(true);
    setError(null);
    try {
      await updateLinkedAccount({ password: nextPassword });
      await recordUsage('비밀번호 변경');
      setHistory(await loadUsageHistory());
      setCurrentPassword('');
      setNextPassword('');
      setConfirmPassword('');
      setMessage('비밀번호를 변경했습니다.');
    } catch {
      setError('비밀번호를 변경하지 못했습니다.');
    } finally {
      setPending(false);
    }
  };

  const pageTitle =
    page === 'settings'
      ? '설정'
      : page === 'privacy'
        ? '개인정보처리방침'
        : page === 'language'
          ? '언어 설정'
          : page === 'password'
            ? '비밀번호 변경'
            : page === 'history'
              ? '사용 내역'
              : page === 'about'
                ? '앱 정보'
                : '계정 관리';

  return (
    <View style={styles.overlay}>
      <SafeAreaView edges={['top', 'bottom']} style={styles.screen}>
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.kicker}>계정</Text>
            <Text style={styles.title}>{pageTitle}</Text>
          </View>
          {page === 'menu' ? (
            <Pressable
              accessibilityLabel="계정 관리 닫기"
              accessibilityRole="button"
              onPress={closeAccountTab}
              style={styles.closeButton}
            >
              <Text style={styles.closeLabel}>닫기</Text>
            </Pressable>
          ) : (
            <Pressable accessibilityRole="button" onPress={() => openPage('menu')} style={styles.closeButton}>
              <Text style={styles.closeLabel}>뒤로</Text>
            </Pressable>
          )}
        </View>

        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          {page === 'menu' ? (
            <View>
              <View style={styles.accountCard}>
                <Text style={styles.accountName}>{linked?.name ?? '연동된 계정'}</Text>
                <Text style={styles.accountEmail}>{linked?.email ?? ''}</Text>
              </View>

              {(
                [
                  { key: 'settings', title: '설정', detail: '이름과 알림' },
                  { key: 'privacy', title: '개인정보처리방침', detail: '기기에 저장되는 정보' },
                  { key: 'language', title: '언어 설정', detail: languageLabel },
                  {
                    key: 'password',
                    title: '비밀번호 변경',
                    detail: linked?.password ? '설정됨' : '아직 없음',
                  },
                  { key: 'history', title: '사용 내역', detail: '계정 활동 기록' },
                  { key: 'about', title: '앱 정보', detail: 'CalenderAI 1.0.0' },
                ] as const
              ).map((item) => (
                <Pressable
                  key={item.key}
                  accessibilityRole="button"
                  onPress={() => openPage(item.key)}
                  style={styles.menuRow}
                >
                  <View style={styles.menuText}>
                    <Text style={styles.menuTitle}>{item.title}</Text>
                    <Text style={styles.menuDetail}>{item.detail}</Text>
                  </View>
                  <Text style={styles.chevron}>›</Text>
                </Pressable>
              ))}
            </View>
          ) : null}

          {page === 'settings' ? (
            <View>
              <Text style={styles.label}>표시 이름</Text>
              <TextInput
                accessibilityLabel="표시 이름"
                onChangeText={setName}
                placeholder="이름"
                placeholderTextColor={colors.muted}
                style={styles.input}
                value={name}
              />
              <Text style={styles.label}>이메일</Text>
              <Text style={styles.readonly}>{linked?.email}</Text>

              <View style={styles.switchRow}>
                <Text style={styles.menuTitle}>알림 받기</Text>
                <Switch
                  accessibilityLabel="알림 받기"
                  onValueChange={toggleNotifications}
                  thumbColor={colors.surface}
                  trackColor={{ false: colors.border, true: colors.accent }}
                  value={prefs.notificationsEnabled}
                />
              </View>

              <Pressable
                accessibilityRole="button"
                disabled={pending}
                onPress={saveName}
                style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}
              >
                <Text style={styles.primaryLabel}>{pending ? '저장 중' : '이름 저장'}</Text>
              </Pressable>
            </View>
          ) : null}

          {page === 'privacy' ? (
            <View style={styles.prose}>
              <Text style={styles.paragraph}>
                CalenderAI는 계정 이메일, 표시 이름, 비밀번호, 언어와 알림 설정을 이 기기에 저장합니다.
              </Text>
              <Text style={styles.paragraph}>
                일정은 앱 안에서 보여 주며, 이메일 연동은 이 기기의 사용자를 구분하기 위한 것입니다. 다른
                서비스로 계정을 보내지 않습니다.
              </Text>
              <Text style={styles.paragraph}>
                로그아웃하면 현재 사용은 게스트로 돌아갑니다. 사용 내역과 언어, 알림 설정은 기기에 남습니다.
              </Text>
            </View>
          ) : null}

          {page === 'language' ? (
            <View>
              {LANGUAGE_OPTIONS.map((option) => {
                const selected = prefs.language === option.value;
                return (
                  <Pressable
                    key={option.value}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => selectLanguage(option.value)}
                    style={styles.menuRow}
                  >
                    <Text style={styles.menuTitle}>{option.label}</Text>
                    <Text style={styles.chevron}>{selected ? '✓' : ''}</Text>
                  </Pressable>
                );
              })}
            </View>
          ) : null}

          {page === 'password' ? (
            <View>
              <Text style={styles.paragraph}>이 기기에 저장된 계정 비밀번호를 바꿉니다.</Text>
              {linked?.password !== null ? (
                <>
                  <Text style={styles.label}>현재 비밀번호</Text>
                  <TextInput
                    accessibilityLabel="현재 비밀번호"
                    onChangeText={setCurrentPassword}
                    secureTextEntry
                    style={styles.input}
                    value={currentPassword}
                  />
                </>
              ) : null}
              <Text style={styles.label}>새 비밀번호</Text>
              <TextInput
                accessibilityLabel="새 비밀번호"
                onChangeText={setNextPassword}
                secureTextEntry
                style={styles.input}
                value={nextPassword}
              />
              <Text style={styles.label}>새 비밀번호 확인</Text>
              <TextInput
                accessibilityLabel="새 비밀번호 확인"
                onChangeText={setConfirmPassword}
                secureTextEntry
                style={styles.input}
                value={confirmPassword}
              />
              <Pressable
                accessibilityRole="button"
                disabled={pending}
                onPress={changePassword}
                style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}
              >
                <Text style={styles.primaryLabel}>{pending ? '변경 중' : '비밀번호 변경'}</Text>
              </Pressable>
            </View>
          ) : null}

          {page === 'history' ? (
            <View>
              {history.length === 0 ? (
                <Text style={styles.paragraph}>아직 사용 내역이 없습니다.</Text>
              ) : (
                history.map((entry) => (
                  <View key={entry.id} style={styles.historyRow}>
                    <Text style={styles.menuTitle}>{entry.title}</Text>
                    <Text style={styles.menuDetail}>{formatWhen(entry.at)}</Text>
                  </View>
                ))
              )}
            </View>
          ) : null}

          {page === 'about' ? (
            <View style={styles.prose}>
              <Text style={styles.menuTitle}>CalenderAI</Text>
              <Text style={styles.paragraph}>버전 1.0.0</Text>
              <Text style={styles.paragraph}>주, 월, 년 달력과 카테고리로 일정을 보는 앱입니다.</Text>
            </View>
          ) : null}

          {message !== null ? <Text style={styles.message}>{message}</Text> : null}
          {error !== null ? <Text style={styles.error}>{error}</Text> : null}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  // 사이드 패널 위에 올려, 로그인된 계정 관리가 캘린더를 덮게 한다.
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.background,
    zIndex: 20,
  },
  screen: {
    flex: 1,
  },
  header: {
    alignItems: 'center',
    borderBottomColor: colors.border,
    borderBottomWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  headerText: {
    flex: 1,
  },
  kicker: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
  },
  title: {
    color: colors.text,
    fontSize: 24,
    fontWeight: '700',
    marginTop: 4,
  },
  closeButton: {
    borderColor: colors.border,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  closeLabel: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  body: {
    alignSelf: 'center',
    maxWidth: 480,
    paddingBottom: 32,
    paddingHorizontal: 20,
    paddingTop: 16,
    width: '100%',
  },
  accountCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 12,
    padding: 16,
  },
  accountName: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
  },
  accountEmail: {
    color: colors.muted,
    fontSize: 14,
    marginTop: 4,
  },
  menuRow: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    marginBottom: 8,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  menuText: {
    flex: 1,
  },
  menuTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  menuDetail: {
    color: colors.muted,
    fontSize: 13,
    marginTop: 2,
  },
  chevron: {
    color: colors.muted,
    fontSize: 20,
    fontWeight: '600',
    marginLeft: 8,
  },
  label: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
    marginTop: 8,
  },
  input: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 12,
    borderWidth: 1,
    color: colors.text,
    fontSize: 16,
    marginBottom: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  readonly: {
    color: colors.muted,
    fontSize: 16,
    marginBottom: 16,
  },
  switchRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  prose: {
    gap: 12,
  },
  paragraph: {
    color: colors.muted,
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 12,
  },
  historyRow: {
    borderBottomColor: colors.border,
    borderBottomWidth: 1,
    paddingVertical: 12,
  },
  primaryButton: {
    alignItems: 'center',
    backgroundColor: colors.accent,
    borderRadius: 12,
    marginTop: 8,
    paddingVertical: 14,
  },
  primaryLabel: {
    color: colors.surface,
    fontSize: 16,
    fontWeight: '700',
  },
  message: {
    color: colors.accent,
    fontSize: 13,
    marginTop: 12,
  },
  error: {
    color: colors.accent,
    fontSize: 13,
    marginTop: 12,
  },
  pressed: {
    opacity: 0.82,
  },
});
