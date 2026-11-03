import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CalendarHeader } from '@/components/CalendarHeader';
import { useCalendar } from '@/store/calendar';
import { colors } from '@/theme';
import { MonthView } from '@/views/MonthView';
import { WeekView } from '@/views/WeekView';
import { YearView } from '@/views/YearView';

export default function CalendarScreen() {
  const {
    categories,
    events,
    selectedDate,
    selectDate,
    mode,
    setMode,
    anchor,
    setAnchor,
    shift,
    goToToday,
    openPanel,
  } = useCalendar();

  return (
    <SafeAreaView edges={['top']} style={styles.container}>
      <CalendarHeader
        anchor={anchor}
        mode={mode}
        onChangeMode={setMode}
        onOpenPanel={openPanel}
        onShift={shift}
        onToday={goToToday}
      />

      <View style={styles.body}>
        {mode === 'week' ? (
          <WeekView
            anchor={anchor}
            categories={categories}
            events={events}
            onSelectDate={selectDate}
            selectedDate={selectedDate}
          />
        ) : null}

        {mode === 'month' ? (
          <MonthView
            anchor={anchor}
            categories={categories}
            events={events}
            onSelectDate={selectDate}
            selectedDate={selectedDate}
          />
        ) : null}

        {mode === 'year' ? (
          <YearView
            anchor={anchor}
            events={events}
            onSelectMonth={(date) => {
              setAnchor(date);
              setMode('month');
            }}
            selectedDate={selectedDate}
          />
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.background,
    flex: 1,
  },
  body: {
    flex: 1,
  },
});
