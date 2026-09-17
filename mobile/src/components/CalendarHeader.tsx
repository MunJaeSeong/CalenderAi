import { Pressable, StyleSheet, Text, View } from 'react-native';

import { MenuButton } from '@/components/MenuButton';
import { ViewSwitcher } from '@/components/ViewSwitcher';
import { formatRangeTitle } from '@/lib/date';
import { colors } from '@/theme';
import type { ViewMode } from '@/types';

type Props = {
  mode: ViewMode;
  anchor: Date;
  onChangeMode: (mode: ViewMode) => void;
  onShift: (direction: 1 | -1) => void;
  onToday: () => void;
  onOpenPanel: () => void;
};

export function CalendarHeader({
  mode,
  anchor,
  onChangeMode,
  onShift,
  onToday,
  onOpenPanel,
}: Props) {
  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <View style={styles.leftGroup}>
          <MenuButton onPress={onOpenPanel} />
          <ViewSwitcher mode={mode} onChange={onChangeMode} />
        </View>
        <Pressable accessibilityRole="button" onPress={onToday} style={styles.todayButton}>
          <Text style={styles.todayLabel}>오늘</Text>
        </Pressable>
      </View>

      <View style={styles.bottomRow}>
        <Text style={styles.title}>{formatRangeTitle(mode, anchor)}</Text>
        <View style={styles.navGroup}>
          <Pressable
            accessibilityLabel="이전"
            accessibilityRole="button"
            onPress={() => onShift(-1)}
            style={styles.navButton}
          >
            <Text style={styles.navLabel}>‹</Text>
          </Pressable>
          <Pressable
            accessibilityLabel="다음"
            accessibilityRole="button"
            onPress={() => onShift(1)}
            style={styles.navButton}
          >
            <Text style={styles.navLabel}>›</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  topRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  leftGroup: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
  },
  todayButton: {
    borderColor: colors.border,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  todayLabel: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '600',
  },
  bottomRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 14,
  },
  title: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '700',
  },
  navGroup: {
    flexDirection: 'row',
    gap: 8,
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
});
