import { StyleSheet, View, type ColorValue } from 'react-native';

/**
 * 탭바 아이콘.
 *
 * expo-router의 Tabs는 tabBarIcon을 주지 않으면 기본 플레이스홀더 글리프를 그리므로,
 * 아이콘 폰트 의존성을 늘리지 않고 View만으로 직접 그린다.
 */
type IconProps = { color: ColorValue };

export function CalendarIcon({ color }: IconProps) {
  return (
    <View style={[styles.frame, { borderColor: color }]}>
      <View style={[styles.headerBar, { backgroundColor: color }]} />
      <View style={styles.dotGrid}>
        {Array.from({ length: 6 }, (_, i) => (
          <View key={i} style={[styles.dot, { backgroundColor: color }]} />
        ))}
      </View>
    </View>
  );
}

export function DayIcon({ color }: IconProps) {
  return (
    <View style={[styles.frame, { borderColor: color }]}>
      <View style={[styles.headerBar, { backgroundColor: color }]} />
      <View style={styles.dayBody}>
        <View style={[styles.dayBlock, { backgroundColor: color }]} />
      </View>
    </View>
  );
}

export function AssistantIcon({ color }: IconProps) {
  return (
    <View style={[styles.assistantBubble, { borderColor: color }]}>
      <View style={[styles.assistantDot, { backgroundColor: color }]} />
      <View style={[styles.assistantDot, { backgroundColor: color }]} />
    </View>
  );
}

export function CategoryIcon({ color }: IconProps) {
  return (
    <View style={styles.categoryFrame}>
      {[0, 1, 2].map((row) => (
        <View key={row} style={styles.categoryRow}>
          <View style={[styles.categoryDot, { backgroundColor: color }]} />
          <View style={[styles.categoryLine, { backgroundColor: color }]} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    borderRadius: 4,
    borderWidth: 1.5,
    height: 20,
    overflow: 'hidden',
    width: 20,
  },
  headerBar: {
    height: 4,
    width: '100%',
  },
  dotGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 1.5,
    padding: 2.5,
  },
  dot: {
    borderRadius: 0.5,
    height: 3,
    width: 3,
  },
  dayBody: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
  },
  dayBlock: {
    borderRadius: 1,
    height: 7,
    width: 10,
  },
  categoryFrame: {
    gap: 3,
    height: 20,
    justifyContent: 'center',
    width: 20,
  },
  categoryRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 3,
  },
  categoryDot: {
    borderRadius: 2,
    height: 4,
    width: 4,
  },
  categoryLine: {
    borderRadius: 1,
    flex: 1,
    height: 2,
  },
  assistantBubble: {
    alignItems: 'center',
    borderRadius: 8,
    borderBottomLeftRadius: 2,
    borderWidth: 1.5,
    flexDirection: 'row',
    gap: 2,
    height: 16,
    justifyContent: 'center',
    width: 20,
  },
  assistantDot: {
    borderRadius: 1,
    height: 2,
    width: 2,
  },
});
