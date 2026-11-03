import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';

type CloseButtonProps = {
  accessibilityLabel: string;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
};

/** 테두리 없는 검정색 X. 화면을 닫는 버튼에만 쓴다. */
export function CloseButton({ accessibilityLabel, onPress, style }: CloseButtonProps) {
  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      hitSlop={8}
      onPress={onPress}
      style={[styles.button, style]}
    >
      <Text style={styles.mark}>×</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 32,
    minWidth: 32,
  },
  mark: {
    color: '#000000',
    fontSize: 28,
    fontWeight: '400',
    lineHeight: 30,
  },
});
