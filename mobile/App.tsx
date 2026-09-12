import { StatusBar } from 'expo-status-bar';
import { SafeAreaView, StyleSheet, Text, View } from 'react-native';

export default function App() {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.eyebrow}>CALENDER AI</Text>
        <Text style={styles.title}>오늘의 일정</Text>
        <Text style={styles.subtitle}>AI와 함께 하루를 정리해 보세요.</Text>
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>예정된 일정이 없습니다</Text>
          <Text style={styles.emptyText}>새로운 일정을 추가하면 여기에 표시됩니다.</Text>
        </View>
      </View>
      <StatusBar style="auto" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F7F5F0',
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 32,
  },
  eyebrow: {
    color: '#B85C38',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 2,
  },
  title: {
    color: '#202522',
    fontSize: 34,
    fontWeight: '700',
    marginTop: 10,
  },
  subtitle: {
    color: '#69716B',
    fontSize: 16,
    marginTop: 8,
  },
  emptyState: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    marginTop: 36,
    padding: 24,
  },
  emptyTitle: {
    color: '#202522',
    fontSize: 18,
    fontWeight: '600',
  },
  emptyText: {
    color: '#69716B',
    fontSize: 14,
    lineHeight: 21,
    marginTop: 8,
  },
});
