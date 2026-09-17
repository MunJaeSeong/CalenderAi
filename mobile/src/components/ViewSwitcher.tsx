import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/theme';
import type { ViewMode } from '@/types';

const MODES: { key: ViewMode; label: string }[] = [
  { key: 'week', label: '주' },
  { key: 'month', label: '월' },
  { key: 'year', label: '년' },
];

type Props = {
  mode: ViewMode;
  onChange: (mode: ViewMode) => void;
  /** 좌측 패널처럼 가로를 가득 채울 때 사용한다. */
  fullWidth?: boolean;
};

export function ViewSwitcher({ mode, onChange, fullWidth = false }: Props) {
  return (
    <View style={[styles.track, fullWidth && styles.trackFull]}>
      {MODES.map(({ key, label }) => {
        const active = key === mode;
        return (
          <Pressable
            key={key}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(key)}
            style={[styles.item, fullWidth && styles.itemFull, active && styles.itemActive]}
          >
            <Text style={[styles.label, active && styles.labelActive]}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    alignSelf: 'flex-start',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    padding: 3,
  },
  trackFull: {
    alignSelf: 'stretch',
  },
  item: {
    borderRadius: 7,
    paddingHorizontal: 18,
    paddingVertical: 7,
  },
  itemFull: {
    alignItems: 'center',
    flex: 1,
    paddingHorizontal: 0,
  },
  itemActive: {
    backgroundColor: colors.accent,
  },
  label: {
    color: colors.muted,
    fontSize: 14,
    fontWeight: '600',
  },
  labelActive: {
    color: colors.surface,
  },
});
