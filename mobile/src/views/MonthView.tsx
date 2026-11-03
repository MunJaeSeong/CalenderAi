import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { categoryColorOf } from '@/lib/category';
import { eventsOnDay, getMonthGrid, isSameDay, WEEKDAY_LABELS } from '@/lib/date';
import { colors } from '@/theme';
import type { CalendarEvent, EventCategory } from '@/types';

const MAX_DOTS = 3;

type Props = {
  anchor: Date;
  categories: EventCategory[];
  events: CalendarEvent[];
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
};

export function MonthView({ anchor, categories, events, selectedDate, onSelectDate }: Props) {
  const days = getMonthGrid(anchor);
  const today = new Date();

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.weekdayRow}>
        {WEEKDAY_LABELS.map((label) => (
          <Text key={label} style={styles.weekdayLabel}>
            {label}
          </Text>
        ))}
      </View>

      <View style={styles.grid}>
        {days.map((day) => {
          const inMonth = day.getMonth() === anchor.getMonth();
          const dayEvents = eventsOnDay(events, day);
          const selected = isSameDay(day, selectedDate);

          return (
            <Pressable
              key={day.toISOString()}
              accessibilityRole="button"
              onPress={() => onSelectDate(day)}
              style={[styles.cell, selected && styles.cellSelected]}
            >
              <View style={[styles.dayBadge, isSameDay(day, today) && styles.todayBadge]}>
                <Text
                  style={[
                    styles.dayNumber,
                    !inMonth && styles.dayNumberMuted,
                    isSameDay(day, today) && styles.todayNumber,
                  ]}
                >
                  {day.getDate()}
                </Text>
              </View>

              <View style={styles.dotRow}>
                {dayEvents.slice(0, MAX_DOTS).map((event) => (
                  <View
                    key={event.id}
                    style={[styles.dot, { backgroundColor: categoryColorOf(categories, event.category_id) }]}
                  />
                ))}
              </View>
              {dayEvents.length > MAX_DOTS ? (
                <Text style={styles.moreLabel}>+{dayEvents.length - MAX_DOTS}</Text>
              ) : null}
            </Pressable>
          );
        })}
      </View>

      <SelectedDayList
        categories={categories}
        date={selectedDate}
        events={eventsOnDay(events, selectedDate)}
      />
    </ScrollView>
  );
}

function SelectedDayList({
  categories,
  date,
  events,
}: {
  categories: EventCategory[];
  date: Date;
  events: CalendarEvent[];
}) {
  return (
    <View style={styles.listSection}>
      <Text style={styles.listTitle}>
        {date.getMonth() + 1}월 {date.getDate()}일 · {events.length}건
      </Text>
      {events.length === 0 ? (
        <Text style={styles.emptyText}>일정이 없습니다.</Text>
      ) : (
        events.map((event) => (
          <View key={event.id} style={styles.listItem}>
            <View
              style={[styles.listBar, { backgroundColor: categoryColorOf(categories, event.category_id) }]}
            />
            <Text style={styles.listItemTitle} numberOfLines={1}>
              {event.title}
            </Text>
          </View>
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: 32,
    paddingHorizontal: 12,
  },
  weekdayRow: {
    flexDirection: 'row',
    marginTop: 12,
  },
  weekdayLabel: {
    color: colors.muted,
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 8,
  },
  cell: {
    alignItems: 'center',
    borderRadius: 10,
    height: 62,
    paddingTop: 4,
    width: `${100 / 7}%`,
  },
  cellSelected: {
    backgroundColor: '#EDE8DF',
  },
  dayBadge: {
    alignItems: 'center',
    borderRadius: 13,
    height: 26,
    justifyContent: 'center',
    width: 26,
  },
  todayBadge: {
    backgroundColor: colors.todayBg,
  },
  dayNumber: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '600',
  },
  dayNumberMuted: {
    color: '#BCB8AF',
  },
  todayNumber: {
    color: colors.todayText,
  },
  dotRow: {
    flexDirection: 'row',
    gap: 3,
    marginTop: 4,
  },
  dot: {
    borderRadius: 2.5,
    height: 5,
    width: 5,
  },
  moreLabel: {
    color: colors.muted,
    fontSize: 9,
    marginTop: 1,
  },
  listSection: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    marginTop: 16,
    padding: 16,
  },
  listTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  emptyText: {
    color: colors.muted,
    fontSize: 13,
    marginTop: 10,
  },
  listItem: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  listBar: {
    borderRadius: 2,
    height: 16,
    width: 4,
  },
  listItemTitle: {
    color: colors.text,
    flex: 1,
    fontSize: 14,
  },
});
