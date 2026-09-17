import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { eventOccursOn, getMonthGrid, isSameDay, WEEKDAY_LABELS } from '@/lib/date';
import { colors } from '@/theme';
import type { CalendarEvent } from '@/types';

const MONTHS = Array.from({ length: 12 }, (_, i) => i);

type Props = {
  anchor: Date;
  events: CalendarEvent[];
  selectedDate: Date;
  onSelectMonth: (date: Date) => void;
};

export function YearView({ anchor, events, selectedDate, onSelectMonth }: Props) {
  const year = anchor.getFullYear();

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.grid}>
        {MONTHS.map((month) => (
          <MiniMonth
            key={month}
            events={events}
            month={month}
            onPress={() => onSelectMonth(new Date(year, month, 1))}
            selected={selectedDate.getFullYear() === year && selectedDate.getMonth() === month}
            year={year}
          />
        ))}
      </View>
    </ScrollView>
  );
}

function MiniMonth({
  year,
  month,
  events,
  selected,
  onPress,
}: {
  year: number;
  month: number;
  events: CalendarEvent[];
  selected: boolean;
  onPress: () => void;
}) {
  const days = getMonthGrid(new Date(year, month, 1));
  const today = new Date();

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={[styles.month, selected && styles.monthSelected]}
    >
      <Text style={styles.monthTitle}>{month + 1}월</Text>

      <View style={styles.weekdayRow}>
        {WEEKDAY_LABELS.map((label) => (
          <Text key={label} style={styles.weekdayLabel}>
            {label}
          </Text>
        ))}
      </View>

      <View style={styles.dayGrid}>
        {days.map((day) => {
          const inMonth = day.getMonth() === month;
          const hasEvent = inMonth && events.some((event) => eventOccursOn(event, day));

          return (
            <View key={day.toISOString()} style={styles.dayCell}>
              <View style={[styles.dayInner, isSameDay(day, today) && styles.dayToday]}>
                <Text
                  style={[
                    styles.dayText,
                    !inMonth && styles.dayTextMuted,
                    isSameDay(day, today) && styles.dayTextToday,
                  ]}
                >
                  {day.getDate()}
                </Text>
              </View>
              <View style={[styles.eventDot, hasEvent && styles.eventDotVisible]} />
            </View>
          );
        })}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: 32,
    paddingHorizontal: 10,
    paddingTop: 12,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  month: {
    borderRadius: 10,
    padding: 6,
    width: '33.33%',
  },
  monthSelected: {
    backgroundColor: '#EDE8DF',
  },
  monthTitle: {
    color: colors.accent,
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 4,
  },
  weekdayRow: {
    flexDirection: 'row',
  },
  weekdayLabel: {
    color: colors.muted,
    flex: 1,
    fontSize: 7,
    textAlign: 'center',
  },
  dayGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 2,
  },
  dayCell: {
    alignItems: 'center',
    width: `${100 / 7}%`,
  },
  dayInner: {
    alignItems: 'center',
    borderRadius: 7,
    height: 14,
    justifyContent: 'center',
    width: 14,
  },
  dayToday: {
    backgroundColor: colors.todayBg,
  },
  dayText: {
    color: colors.text,
    fontSize: 8,
  },
  dayTextMuted: {
    color: '#CDC9C0',
  },
  dayTextToday: {
    color: colors.todayText,
    fontWeight: '700',
  },
  eventDot: {
    backgroundColor: 'transparent',
    borderRadius: 1.5,
    height: 3,
    marginTop: 1,
    width: 3,
  },
  eventDotVisible: {
    backgroundColor: colors.accent,
  },
});
