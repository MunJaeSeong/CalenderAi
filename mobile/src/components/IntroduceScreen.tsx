import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  KeyboardAvoidingView,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { INTRO_SLIDES, LAST_SLIDE_INDEX } from '@/introduce/slides';
import { useSession } from '@/session/SessionProvider';
import { categoryColors, colors } from '@/theme';

/** 로컬 파트와 도메인이 있는 주소만 계정 연동으로 받는다. */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** 슬라이드 키에 맞춰 앱 기능을 단순한 도형으로 보여 준다. */
function SlideArt({ slideKey }: { slideKey: string }) {
  // 첫 장: 날짜 칸과 일정 막대가 있는 작은 달력.
  if (slideKey === 'welcome') {
    return (
      <View style={styles.artCard}>
        <Text style={styles.artTitle}>10월</Text>
        <View style={styles.grid}>
          {Array.from({ length: 21 }, (_, cell) => (
            <View
              key={cell}
              style={[styles.cell, cell === 10 && styles.cellToday]}
            />
          ))}
        </View>
        <View style={styles.artBar} />
        <View style={[styles.artBar, styles.artBarShort]} />
      </View>
    );
  }

  // 둘째 장: 달력 헤더와 같은 주·월·년 전환.
  if (slideKey === 'views') {
    return (
      <View style={styles.modeRow}>
        {['주', '월', '년'].map((label) => {
          const active = label === '월';
          return (
            <View key={label} style={[styles.modeChip, active && styles.modeChipActive]}>
              <Text style={[styles.modeLabel, active && styles.modeLabelActive]}>{label}</Text>
            </View>
          );
        })}
      </View>
    );
  }

  // 셋째 장: 카테고리 색으로 하루를 나누는 모습.
  if (slideKey === 'day') {
    const rows = [
      { name: '업무', color: categoryColors[2] },
      { name: '개인', color: categoryColors[1] },
      { name: '공부', color: categoryColors[3] },
      { name: '건강', color: categoryColors[0] },
    ];

    return (
      <View style={styles.artCard}>
        {rows.map((row) => (
          <View key={row.name} style={styles.categoryRow}>
            <View style={[styles.categorySwatch, { backgroundColor: row.color }]} />
            <Text style={styles.categoryName}>{row.name}</Text>
          </View>
        ))}
      </View>
    );
  }

  // 마지막 장: 아래 버튼이 선택이므로 그림 대신 짧은 안내만 둔다.
  return (
    <View style={styles.startMark}>
      <Text style={styles.startMarkText}>시작</Text>
    </View>
  );
}

/** 앱을 처음 열 때 기능을 넘기며 보여주고, 마지막에 시작 방법을 고르게 한다. */
export function IntroduceScreen() {
  const { width } = useWindowDimensions();
  const { enterAsGuest, linkWithEmail } = useSession();
  // 가로 위치는 인덱스와 따로 애니메이션해서, 버튼으로 여러 장을 건너뛰어도 내용이 따라오게 한다.
  const offset = useRef(new Animated.Value(0)).current;
  const indexRef = useRef(0);

  const [index, setIndex] = useState(0);
  // choose는 두 버튼, email은 마지막 슬라이드 안의 연동 폼.
  const [authMode, setAuthMode] = useState<'choose' | 'email'>('choose');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const isLast = index === LAST_SLIDE_INDEX;
  const authModeRef = useRef(authMode);
  authModeRef.current = authMode;

  // 마지막 장이 아니면 연동 폼을 닫아, 다시 돌아왔을 때 선택부터 보이게 한다.
  useEffect(() => {
    if (!isLast) {
      setAuthMode('choose');
      setError(null);
    }
  }, [isLast]);

  // 창 너비가 바뀌면 현재 장이 화면 왼쪽에 붙도록 위치를 다시 맞춘다.
  useEffect(() => {
    offset.setValue(-indexRef.current * width);
  }, [offset, width]);

  // 스와이프 핸들러는 한 번만 만들고, 최신 이동 함수를 이 ref로 호출한다.
  const goToRef = useRef<(next: number) => void>(() => {});

  /** 버튼·점·스와이프로 슬라이드를 옮긴다. 보이는 장과 아래 버튼이 같은 인덱스를 쓴다. */
  const goTo = (next: number) => {
    const clamped = Math.min(Math.max(next, 0), LAST_SLIDE_INDEX);
    indexRef.current = clamped;
    setIndex(clamped);
    // 웹에는 네이티브 드라이버가 없어, JS 애니메이션으로 장 위치를 맞춘다.
    Animated.timing(offset, {
      toValue: -clamped * width,
      duration: 280,
      useNativeDriver: false,
    }).start();
  };
  goToRef.current = goTo;

  // 가로로 충분히 움직이면 이전·다음 장으로 넘긴다. 이메일 입력 중에는 막는다.
  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gesture) =>
        authModeRef.current === 'choose' &&
        Math.abs(gesture.dx) > 12 &&
        Math.abs(gesture.dx) > Math.abs(gesture.dy),
      onPanResponderRelease: (_, gesture) => {
        if (gesture.dx <= -48) {
          goToRef.current(indexRef.current + 1);
          return;
        }
        if (gesture.dx >= 48) {
          goToRef.current(indexRef.current - 1);
        }
      },
    })
  ).current;

  /** 계정을 만들지 않고 캘린더로 들어간다. */
  const handleGuest = async () => {
    if (pending) {
      return;
    }

    setPending(true);
    try {
      await enterAsGuest();
    } finally {
      setPending(false);
    }
  };

  /** 이메일 형식을 확인한 뒤 계정을 연동하고 앱을 연다. */
  const handleLinkEmail = async () => {
    if (pending) {
      return;
    }

    const trimmedEmail = email.trim();
    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setError('이메일 형식을 확인해 주세요.');
      return;
    }
    setPending(true);
    try {
      await linkWithEmail({ email: trimmedEmail, name });
    } catch {
      setError('계정을 저장하지 못했습니다. 다시 시도해 주세요.');
    } finally {
      setPending(false);
    }
  };

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.screen}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.screen}
      >
        {/* 소개 본문. 인덱스가 바뀌면 가로로 미끄러져 다음 장을 보여 준다. */}
        <View style={styles.pagerHost} {...panResponder.panHandlers}>
          <Animated.View
            style={[
              styles.track,
              {
                width: width * INTRO_SLIDES.length,
                transform: [{ translateX: offset }],
              },
            ]}
          >
            {INTRO_SLIDES.map((slide) => (
              <View key={slide.key} style={[styles.page, { width }]}>
                <View style={styles.pageInner}>
                  <SlideArt slideKey={slide.key} />
                  <Text style={styles.kicker}>{slide.kicker}</Text>
                  <Text style={styles.title}>{slide.title}</Text>
                  <Text style={styles.body}>{slide.body}</Text>
                </View>
              </View>
            ))}
          </Animated.View>
        </View>

        <View style={styles.footer}>
          {/* 몇 번째 소개인지 보여주고, 점을 눌러 해당 장으로 이동한다. */}
          <View style={styles.dots}>
            {INTRO_SLIDES.map((slide, dotIndex) => {
              const active = dotIndex === index;
              return (
                <Pressable
                  key={slide.key}
                  accessibilityLabel={`${dotIndex + 1}번째 소개`}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => goTo(dotIndex)}
                  style={[styles.dot, active && styles.dotActive]}
                />
              );
            })}
          </View>

          {isLast && authMode === 'email' ? (
            // 마지막 슬라이드 안에서 이메일 계정을 연동하는 입력.
            <View style={styles.form}>
              <Text style={styles.formLabel}>이름 (선택)</Text>
              <TextInput
                accessibilityLabel="이름"
                autoComplete="name"
                onChangeText={setName}
                placeholder="표시 이름"
                placeholderTextColor={colors.muted}
                style={styles.input}
                value={name}
              />
              <Text style={styles.formLabel}>이메일</Text>
              <TextInput
                accessibilityLabel="이메일"
                autoCapitalize="none"
                autoComplete="email"
                autoCorrect={false}
                keyboardType="email-address"
                onChangeText={(value) => {
                  setEmail(value);
                  setError(null);
                }}
                onSubmitEditing={handleLinkEmail}
                placeholder="name@example.com"
                placeholderTextColor={colors.muted}
                style={styles.input}
                value={email}
              />
              {error !== null ? <Text style={styles.error}>{error}</Text> : null}
              <Pressable
                accessibilityRole="button"
                disabled={pending}
                onPress={() => {
                  void handleLinkEmail();
                }}
                style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}
              >
                <Text style={styles.primaryLabel}>{pending ? '연동 중' : '연동하고 시작'}</Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setAuthMode('choose');
                  setError(null);
                }}
                style={styles.textButton}
              >
                <Text style={styles.textButtonLabel}>다른 방법으로</Text>
              </Pressable>
            </View>
          ) : null}

          {isLast && authMode === 'choose' ? (
            // 마지막 슬라이드의 두 가지 시작 방법.
            <View style={styles.actions}>
              <Pressable
                accessibilityRole="button"
                disabled={pending}
                onPress={handleGuest}
                style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}
              >
                <Text style={styles.secondaryLabel}>게스트로 시작</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => setAuthMode('email')}
                style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}
              >
                <Text style={styles.primaryLabel}>이메일로 시작</Text>
              </Pressable>
            </View>
          ) : null}

          {!isLast ? (
            // 마지막 장 전까지는 넘기거나, 시작 선택으로 바로 간다.
            <View style={styles.actions}>
              <View style={styles.navRow}>
                <Pressable
                  accessibilityRole="button"
                  disabled={index === 0}
                  onPress={() => goTo(index - 1)}
                  style={styles.textButton}
                >
                  <Text style={[styles.textButtonLabel, index === 0 && styles.textButtonDisabled]}>
                    이전
                  </Text>
                </Pressable>
                <Pressable accessibilityRole="button" onPress={() => goTo(LAST_SLIDE_INDEX)} style={styles.textButton}>
                  <Text style={styles.textButtonLabel}>시작 방법으로</Text>
                </Pressable>
              </View>
              <Pressable
                accessibilityRole="button"
                onPress={() => goTo(index + 1)}
                style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}
              >
                <Text style={styles.primaryLabel}>다음</Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  // 소개 전체 배경은 캘린더와 같은 색을 써서 진입이 이어지게 한다.
  screen: {
    backgroundColor: colors.background,
    flex: 1,
  },
  pagerHost: {
    flex: 1,
    overflow: 'hidden',
  },
  // 슬라이드를 한 줄로 이어 붙여, translateX만으로 현재 장을 고른다.
  track: {
    flex: 1,
    flexDirection: 'row',
  },
  page: {
    justifyContent: 'center',
  },
  pageInner: {
    alignSelf: 'center',
    maxWidth: 440,
    paddingHorizontal: 28,
    width: '100%',
  },
  artCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 18,
    borderWidth: 1,
    marginBottom: 28,
    padding: 16,
  },
  artTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
  },
  // 7칸씩 끊기면 달력처럼 보이게, 칸 너비와 간격을 더해 폭을 고정한다.
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    width: 7 * 16 + 6 * 6,
  },
  cell: {
    backgroundColor: colors.background,
    borderRadius: 4,
    height: 16,
    width: 16,
  },
  cellToday: {
    backgroundColor: colors.accent,
  },
  artBar: {
    backgroundColor: categoryColors[2],
    borderRadius: 4,
    height: 8,
    marginTop: 14,
    width: '78%',
  },
  artBarShort: {
    backgroundColor: categoryColors[1],
    marginTop: 8,
    width: '48%',
  },
  modeRow: {
    alignSelf: 'flex-start',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    marginBottom: 28,
    padding: 4,
  },
  modeChip: {
    borderRadius: 8,
    paddingHorizontal: 22,
    paddingVertical: 10,
  },
  modeChipActive: {
    backgroundColor: colors.accent,
  },
  modeLabel: {
    color: colors.muted,
    fontSize: 15,
    fontWeight: '700',
  },
  modeLabelActive: {
    color: colors.surface,
  },
  categoryRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 8,
  },
  categorySwatch: {
    borderRadius: 6,
    height: 14,
    width: 14,
  },
  categoryName: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '600',
  },
  startMark: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(184, 92, 56, 0.12)',
    borderRadius: 14,
    marginBottom: 28,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  startMarkText: {
    color: colors.accent,
    fontSize: 13,
    fontWeight: '700',
  },
  kicker: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: 8,
  },
  title: {
    color: colors.text,
    fontSize: 32,
    fontWeight: '700',
    marginBottom: 12,
  },
  body: {
    color: colors.muted,
    fontSize: 16,
    lineHeight: 24,
  },
  footer: {
    alignSelf: 'center',
    maxWidth: 440,
    paddingBottom: 12,
    paddingHorizontal: 28,
    width: '100%',
  },
  dots: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 18,
  },
  dot: {
    backgroundColor: colors.border,
    borderRadius: 4,
    height: 8,
    width: 8,
  },
  dotActive: {
    backgroundColor: colors.accent,
    width: 22,
  },
  actions: {
    gap: 10,
  },
  navRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  form: {
    gap: 8,
  },
  formLabel: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '600',
    marginTop: 4,
  },
  input: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 12,
    borderWidth: 1,
    color: colors.text,
    fontSize: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  error: {
    color: colors.accent,
    fontSize: 13,
  },
  primaryButton: {
    alignItems: 'center',
    backgroundColor: colors.accent,
    borderRadius: 12,
    paddingVertical: 14,
  },
  primaryLabel: {
    color: colors.surface,
    fontSize: 16,
    fontWeight: '700',
  },
  secondaryButton: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 14,
  },
  secondaryLabel: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  textButton: {
    paddingVertical: 8,
  },
  textButtonLabel: {
    color: colors.muted,
    fontSize: 14,
    fontWeight: '600',
  },
  textButtonDisabled: {
    opacity: 0.35,
  },
  pressed: {
    opacity: 0.82,
  },
});
