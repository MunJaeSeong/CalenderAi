import { Pressable, StyleSheet, View } from 'react-native';

import { colors } from '@/theme';

/** 좌측 패널을 여는 햄버거 버튼. */
export function MenuButton({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      accessibilityLabel="메뉴 열기"
      accessibilityRole="button"
      onPress={onPress}
      style={styles.button}
    >
      <View style={styles.line} />
      <View style={styles.line} />
      <View style={styles.line} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    gap: 4,
    height: 36,
    justifyContent: 'center',
    width: 36,
  },
  line: {
    backgroundColor: colors.text,
    borderRadius: 1,
    height: 2,
    width: 18,
  },
});
