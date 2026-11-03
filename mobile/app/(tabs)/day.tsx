import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { addDays, eventsOnDay, formatTime, isSameDay, startOfDay, WEEKDAY_LABELS } from '@/lib/date';
import { MenuButton } from '@/components/MenuButton';
import { categoryColorOf, categoryNameOf } from '@/lib/category';
import { useCalendar } from '@/store/calendar';
import { colors } from '@/theme';

export default function DayScreen() {
  const { categories, events, selectedDate, setSelectedDate, openPanel } = useCalendar();
  const dayEvents = eventsOnDay(events, selectedDate);
  const today = startOfDay(new Date());

  return (
    <SafeAreaView edges={['top']} style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <MenuButton onPress={openPanel} />
          <View>
            <Text style={styles.weekday}>{WEEKDAY_LABELS[selectedDate.getDay()]}요일</Text>
            <Text style={styles.title}>
              {selectedDate.getMonth() + 1}월 {selectedDate.getDate()}일
            </Text>
          </View>
        </View>

        <View style={styles.navGroup}>
          <Pressable
            accessibilityLabel="이전 날"
            accessibilityRole="button"
            onPress={() => setSelectedDate(addDays(selectedDate, -1))}
            style={styles.navButton}
          >
            <Text style={styles.navLabel}>‹</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => setSelectedDate(today)}
            style={styles.todayButton}
          >
            <Text style={styles.todayLabel}>오늘</Text>
          </Pressable>
          <Pressable
            accessibilityLabel="다음 날"
            accessibilityRole="button"
            onPress={() => setSelectedDate(addDays(selectedDate, 1))}
            style={styles.navButton}
          >
            <Text style={styles.navLabel}>›</Text>
          </Pressable>
        </View>
      </View>

      {isSameDay(selectedDate, today) ? <Text style={styles.todayBadge}>오늘</Text> : null}

      <ScrollView contentContainerStyle={styles.list}>
        {dayEvents.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>예정된 일정이 없습니다</Text>
            <Text style={styles.emptyText}>달력에서 다른 날짜를 선택해 보세요.</Text>
          </View>
        ) : (
          dayEvents.map((event) => (
            <View key={event.id} style={styles.card}>
              <View style={[styles.bar, { backgroundColor: categoryColorOf(categories, event.category_id) }]} />
              <View style={styles.cardBody}>
                <Text style={styles.cardTime}>
                  {formatTime(event.start_time)} – {formatTime(event.end_time)}
                </Text>
                <Text style={styles.cardTitle}>{event.title}</Text>
                <View style={styles.metaRow}>
                  <Text style={styles.metaCategory}>{categoryNameOf(categories, event.category_id)}</Text>
                  {event.location ? (
                    <Text style={styles.metaLocation}>· {event.location}</Text>
                  ) : null}
                </View>
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.background,
    flex: 1,
  },
  header: {
    alignItems: 'flex-end',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  headerLeft: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
  },
  weekday: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
  },
  title: {
    color: colors.text,
    fontSize: 26,
    fontWeight: '700',
    marginTop: 2,
  },
  navGroup: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  navButton: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    height: 32,
    justifyContent: 'center',
    width: 32,
  },
  navLabel: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
    lineHeight: 20,
  },
  todayButton: {
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  todayLabel: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '600',
  },
  todayBadge: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: '600',
    paddingHorizontal: 16,
    paddingTop: 6,
  },
  list: {
    padding: 16,
    paddingBottom: 32,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    flexDirection: 'row',
    marginBottom: 12,
    overflow: 'hidden',
  },
  bar: {
    width: 5,
  },
  cardBody: {
    flex: 1,
    padding: 14,
  },
  cardTime: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '600',
  },
  cardTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '700',
    marginTop: 4,
  },
  metaRow: {
    flexDirection: 'row',
    gap: 4,
    marginTop: 6,
  },
  metaCategory: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: '600',
  },
  metaLocation: {
    color: colors.muted,
    fontSize: 12,
  },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 24,
  },
  emptyTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '600',
  },
  emptyText: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 8,
  },
});
