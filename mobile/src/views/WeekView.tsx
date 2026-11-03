import { useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { categoryColorOf } from '@/lib/category';
import { eventsOnDay, getWeekDays, isSameDay, startOfDay, WEEKDAY_LABELS } from '@/lib/date';
import { colors } from '@/theme';
import type { CalendarEvent, EventCategory } from '@/types';

const HOUR_HEIGHT = 52;
const GUTTER_WIDTH = 44;
const HOURS = Array.from({ length: 24 }, (_, i) => i);

type Props = {
  anchor: Date;
  categories: EventCategory[];
  events: CalendarEvent[];
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
};

export function WeekView({ anchor, categories, events, selectedDate, onSelectDate }: Props) {
  const days = getWeekDays(anchor);
  const today = new Date();
  const scrollRef = useRef<ScrollView>(null);

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View style={{ width: GUTTER_WIDTH }} />
        {days.map((day) => {
          const selected = isSameDay(day, selectedDate);
          return (
            <Pressable
              key={day.toISOString()}
              accessibilityRole="button"
              onPress={() => onSelectDate(day)}
              style={styles.headerCell}
            >
              <Text style={styles.headerWeekday}>{WEEKDAY_LABELS[day.getDay()]}</Text>
              <View
                style={[
                  styles.headerBadge,
                  isSameDay(day, today) && styles.headerBadgeToday,
                  selected && !isSameDay(day, today) && styles.headerBadgeSelected,
                ]}
              >
                <Text
                  style={[styles.headerDate, isSameDay(day, today) && styles.headerDateToday]}
                >
                  {day.getDate()}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.scrollContent}
        onLayout={() => scrollRef.current?.scrollTo({ y: 8 * HOUR_HEIGHT, animated: false })}
      >
        <View style={styles.body}>
          <View style={styles.gutter}>
            {HOURS.map((hour) => (
              <View key={hour} style={styles.gutterCell}>
                <Text style={styles.gutterLabel}>{String(hour).padStart(2, '0')}</Text>
              </View>
            ))}
          </View>

          <View style={styles.columns}>
            {HOURS.map((hour) => (
              <View key={hour} style={[styles.hourLine, { top: hour * HOUR_HEIGHT }]} />
            ))}

            {days.map((day) => (
              <View key={day.toISOString()} style={styles.column}>
                {eventsOnDay(events, day).map((event) => (
                  <EventBlock key={event.id} categories={categories} day={day} event={event} />
                ))}
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

/** 자정을 넘기는 일정은 해당 날짜 안으로 잘라서 그린다. */
function EventBlock({
  categories,
  day,
  event,
}: {
  categories: EventCategory[];
  day: Date;
  event: CalendarEvent;
}) {
  const dayStart = startOfDay(day).getTime();
  const dayEnd = dayStart + 24 * 60 * 60 * 1000;
  const start = Math.max(new Date(event.start_time).getTime(), dayStart);
  const end = Math.min(new Date(event.end_time).getTime(), dayEnd);

  const top = ((start - dayStart) / (60 * 60 * 1000)) * HOUR_HEIGHT;
  const height = Math.max(((end - start) / (60 * 60 * 1000)) * HOUR_HEIGHT, 18);

  return (
    <View
      style={[
        styles.eventBlock,
        { backgroundColor: categoryColorOf(categories, event.category_id), height, top },
      ]}
    >
      <Text numberOfLines={2} style={styles.eventTitle}>
        {event.title}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerRow: {
    borderBottomColor: colors.border,
    borderBottomWidth: 1,
    flexDirection: 'row',
    paddingBottom: 8,
    paddingTop: 12,
  },
  headerCell: {
    alignItems: 'center',
    flex: 1,
  },
  headerWeekday: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '600',
  },
  headerBadge: {
    alignItems: 'center',
    borderRadius: 13,
    height: 26,
    justifyContent: 'center',
    marginTop: 3,
    width: 26,
  },
  headerBadgeToday: {
    backgroundColor: colors.todayBg,
  },
  headerBadgeSelected: {
    backgroundColor: '#EDE8DF',
  },
  headerDate: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  headerDateToday: {
    color: colors.todayText,
  },
  scrollContent: {
    paddingBottom: 24,
  },
  body: {
    flexDirection: 'row',
  },
  gutter: {
    width: GUTTER_WIDTH,
  },
  gutterCell: {
    height: HOUR_HEIGHT,
    paddingRight: 6,
    paddingTop: 0,
  },
  gutterLabel: {
    color: colors.muted,
    fontSize: 10,
    textAlign: 'right',
    transform: [{ translateY: -5 }],
  },
  columns: {
    flex: 1,
    flexDirection: 'row',
    position: 'relative',
  },
  hourLine: {
    backgroundColor: colors.border,
    height: 1,
    left: 0,
    position: 'absolute',
    right: 0,
  },
  column: {
    borderLeftColor: colors.border,
    borderLeftWidth: 1,
    flex: 1,
    height: 24 * HOUR_HEIGHT,
    position: 'relative',
  },
  eventBlock: {
    borderRadius: 4,
    left: 1,
    paddingHorizontal: 3,
    paddingVertical: 2,
    position: 'absolute',
    right: 1,
  },
  eventTitle: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '600',
    lineHeight: 11,
  },
});
