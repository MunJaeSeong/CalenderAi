import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { eventsInRange, eventsOnDay, formatTime, getRange, WEEKDAY_LABELS } from '@/lib/date';
import { categoryColorOf } from '@/mocks/events';
import { UNCATEGORIZED_ID, useCalendar } from '@/store/calendar';
import { colors } from '@/theme';
import type { CalendarEvent } from '@/types';

const MAX_WIDTH = 300;
const DURATION = 220;

const SETTINGS_ROWS = ['알림', '테마', '계정 관리', '로그아웃'] as const;

export function SidePanel() {
  const {
    isPanelOpen,
    closePanel,
    anchor,
    events,
    allEvents,
    categories,
    enabledCategoryIds,
    toggleCategory,
    goToToday,
    selectDate,
  } = useCalendar();

  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const panelWidth = Math.min(MAX_WIDTH, width * 0.86);

  const progress = useRef(new Animated.Value(0)).current;
  // 닫힘 애니메이션이 끝나면 트리에서 완전히 걷어낸다. 화면 밖에 남겨 두면
  // 보조 기술과 키보드 탭 이동이 숨은 패널 안으로 들어가 버린다.
  const [isMounted, setIsMounted] = useState(isPanelOpen);

  useEffect(() => {
    if (isPanelOpen) {
      setIsMounted(true);
    }

    const animation = Animated.timing(progress, {
      toValue: isPanelOpen ? 1 : 0,
      duration: DURATION,
      useNativeDriver: true,
    });

    animation.start(({ finished }) => {
      if (finished && !isPanelOpen) {
        setIsMounted(false);
      }
    });

    return () => animation.stop();
  }, [isPanelOpen, progress]);

  const translateX = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [-panelWidth, 0],
  });

  if (!isMounted) {
    return null;
  }

  const today = new Date();
  const todayEvents = eventsOnDay(events, today);
  const monthRange = getRange('month', anchor);
  const monthEvents = eventsInRange(events, monthRange);

  const handleJumpToToday = () => {
    goToToday();
    closePanel();
  };

  return (
    <View
      accessibilityElementsHidden={!isPanelOpen}
      accessibilityViewIsModal={isPanelOpen}
      aria-hidden={!isPanelOpen}
      importantForAccessibility={isPanelOpen ? 'auto' : 'no-hide-descendants'}
      pointerEvents={isPanelOpen ? 'auto' : 'none'}
      style={StyleSheet.absoluteFill}
    >
      <Animated.View style={[styles.backdrop, { opacity: progress }]}>
        <Pressable
          accessibilityLabel="패널 닫기"
          accessibilityRole="button"
          onPress={closePanel}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>

      <Animated.View
        style={[
          styles.panel,
          {
            paddingBottom: insets.bottom,
            paddingTop: insets.top + 8,
            transform: [{ translateX }],
            width: panelWidth,
          },
        ]}
      >
        <View style={styles.topBlock}>
          <View style={styles.titleRow}>
            <Text style={styles.brand}>CALENDER AI</Text>
            <Pressable
              accessibilityLabel="닫기"
              accessibilityRole="button"
              onPress={closePanel}
              style={styles.closeButton}
            >
              <Text style={styles.closeIcon}>✕</Text>
            </Pressable>
          </View>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          nestedScrollEnabled
          showsVerticalScrollIndicator
          style={styles.scroll}
        >
          {/* 상단 — 오늘 일과와 오늘 버튼 */}
          <Section title="오늘 일과">
            <View style={styles.todayRow}>
              <View style={styles.todayTextGroup}>
                <Text style={styles.todayDate}>
                  {today.getMonth() + 1}월 {today.getDate()}일
                </Text>
                <Text style={styles.todayWeekday}>
                  {WEEKDAY_LABELS[today.getDay()]}요일 · {todayEvents.length}건
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                onPress={handleJumpToToday}
                style={styles.todayButton}
              >
                <Text style={styles.todayButtonLabel}>오늘</Text>
              </Pressable>
            </View>

            {todayEvents.length === 0 ? (
              <Text style={styles.emptyText}>오늘 일정이 없습니다.</Text>
            ) : (
              todayEvents.map((event) => (
                <EventRow
                  key={event.id}
                  event={event}
                  timeLabel={formatTime(event.start_time)}
                  onPress={() => {
                    selectDate(today);
                    closePanel();
                  }}
                />
              ))
            )}
          </Section>

          {/* 중단 — 이번 달 일과와 카테고리 */}
          <Section title={`이번 달 일과 · ${monthEvents.length}건`}>
            {monthEvents.length === 0 ? (
              <Text style={styles.emptyText}>이번 달 일정이 없습니다.</Text>
            ) : (
              monthEvents.map((event) => {
                const day = new Date(event.start_time);
                return (
                  <EventRow
                    key={event.id}
                    event={event}
                    timeLabel={`${day.getMonth() + 1}/${day.getDate()}`}
                    onPress={() => {
                      selectDate(day);
                      closePanel();
                    }}
                  />
                );
              })
            )}
          </Section>

          <Section title="카테고리">
            {[
              ...categories.map((category) => ({
                id: category.id,
                name: category.name,
                color: category.color,
              })),
              { id: UNCATEGORIZED_ID, name: '미분류', color: colors.muted },
            ].map((row) => {
              const checked = enabledCategoryIds.includes(row.id);
              const count = allEvents.filter(
                (event) => (event.category_id ?? UNCATEGORIZED_ID) === row.id
              ).length;

              return (
                <Pressable
                  key={row.id}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked }}
                  onPress={() => toggleCategory(row.id)}
                  style={styles.categoryRow}
                >
                  <View
                    style={[
                      styles.checkbox,
                      { borderColor: row.color },
                      checked && { backgroundColor: row.color },
                    ]}
                  >
                    {checked ? <Text style={styles.checkmark}>✓</Text> : null}
                  </View>
                  <Text style={[styles.categoryName, !checked && styles.categoryNameOff]}>
                    {row.name}
                  </Text>
                  <Text style={styles.categoryCount}>{count}</Text>
                </Pressable>
              );
            })}
          </Section>

          {/* 하단 — 계정 및 설정. 내용이 짧으면 패널 바닥에 붙고, 길면 스크롤로 내려간다. */}
          <View style={styles.footer}>
            <Text style={styles.sectionTitle}>계정 및 설정</Text>
            <View style={styles.accountRow}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>C</Text>
              </View>
              <View style={styles.accountTextGroup}>
                <Text style={styles.accountName}>게스트</Text>
                <Text style={styles.accountEmail}>로그인하지 않음</Text>
              </View>
            </View>

            <View style={styles.settingsRow}>
              {SETTINGS_ROWS.map((label) => (
                <Pressable key={label} accessibilityRole="button" style={styles.settingsChip}>
                  <Text style={styles.settingsChipLabel}>{label}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        </ScrollView>
      </Animated.View>
    </View>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

function EventRow({
  event,
  timeLabel,
  onPress,
}: {
  event: CalendarEvent;
  timeLabel: string;
  onPress: () => void;
}) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.eventRow}>
      <View style={[styles.eventBar, { backgroundColor: categoryColorOf(event.category_id) }]} />
      <Text style={styles.eventTime}>{timeLabel}</Text>
      <Text numberOfLines={1} style={styles.eventTitle}>
        {event.title}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    backgroundColor: 'rgba(32, 37, 34, 0.35)',
    bottom: 0,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  panel: {
    backgroundColor: colors.surface,
    borderRightColor: colors.border,
    borderRightWidth: 1,
    bottom: 0,
    left: 0,
    position: 'absolute',
    top: 0,
  },
  topBlock: {
    borderBottomColor: colors.border,
    borderBottomWidth: 1,
    paddingBottom: 12,
    paddingHorizontal: 16,
  },
  titleRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  brand: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 2,
  },
  closeButton: {
    alignItems: 'center',
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    height: 28,
    justifyContent: 'center',
    width: 28,
  },
  closeIcon: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '700',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  section: {
    borderBottomColor: colors.border,
    borderBottomWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  sectionTitle: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: 10,
    textTransform: 'uppercase',
  },
  todayRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  todayTextGroup: {
    flex: 1,
  },
  todayDate: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
  },
  todayWeekday: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 2,
  },
  todayButton: {
    backgroundColor: colors.accent,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  todayButtonLabel: {
    color: colors.surface,
    fontSize: 13,
    fontWeight: '700',
  },
  emptyText: {
    color: colors.muted,
    fontSize: 12,
  },
  eventRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 5,
  },
  eventBar: {
    borderRadius: 2,
    height: 14,
    width: 3,
  },
  eventTime: {
    color: colors.muted,
    fontSize: 11,
    fontVariant: ['tabular-nums'],
    width: 38,
  },
  eventTitle: {
    color: colors.text,
    flex: 1,
    fontSize: 13,
  },
  categoryRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
    paddingVertical: 7,
  },
  checkbox: {
    alignItems: 'center',
    borderRadius: 5,
    borderWidth: 2,
    height: 18,
    justifyContent: 'center',
    width: 18,
  },
  checkmark: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '900',
  },
  categoryName: {
    color: colors.text,
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
  },
  categoryNameOff: {
    color: colors.muted,
    fontWeight: '400',
  },
  categoryCount: {
    color: colors.muted,
    fontSize: 11,
  },
  footer: {
    backgroundColor: colors.background,
    marginTop: 'auto',
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  accountRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
  },
  avatar: {
    alignItems: 'center',
    backgroundColor: colors.accent,
    borderRadius: 16,
    height: 32,
    justifyContent: 'center',
    width: 32,
  },
  avatarText: {
    color: colors.surface,
    fontSize: 14,
    fontWeight: '700',
  },
  accountTextGroup: {
    flex: 1,
  },
  accountName: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  accountEmail: {
    color: colors.muted,
    fontSize: 11,
    marginTop: 1,
  },
  settingsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 10,
  },
  settingsChip: {
    borderColor: colors.border,
    borderRadius: 7,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  settingsChipLabel: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '600',
  },
});
