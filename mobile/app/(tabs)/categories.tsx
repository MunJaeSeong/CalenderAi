import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MenuButton } from '@/components/MenuButton';
import { UNCATEGORIZED_ID, useCalendar } from '@/store/calendar';
import { colors } from '@/theme';

export default function CategoriesScreen() {
  const { categories, allEvents, enabledCategoryIds, toggleCategory, setAllCategories, openPanel } =
    useCalendar();

  const rows = [
    ...categories.map((category) => ({
      id: category.id,
      name: category.name,
      color: category.color,
    })),
    { id: UNCATEGORIZED_ID, name: '미분류', color: colors.muted },
  ];

  const allEnabled = rows.every((row) => enabledCategoryIds.includes(row.id));

  return (
    <SafeAreaView edges={['top']} style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <MenuButton onPress={openPanel} />
          <View>
            <Text style={styles.eyebrow}>CATEGORY</Text>
            <Text style={styles.title}>카테고리별 보기</Text>
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={() => setAllCategories(!allEnabled)}
          style={styles.toggleAll}
        >
          <Text style={styles.toggleAllLabel}>{allEnabled ? '모두 해제' : '모두 선택'}</Text>
        </Pressable>
      </View>

      <Text style={styles.hint}>선택한 카테고리만 달력과 일간 보기에 표시됩니다.</Text>

      <ScrollView contentContainerStyle={styles.list}>
        {rows.map((row) => {
          const checked = enabledCategoryIds.includes(row.id);
          const count = allEvents.filter(
            (event) => (event.category_id ?? UNCATEGORIZED_ID) === row.id
          ).length;

          return (
            <Pressable
              key={row.id}
              accessibilityRole="checkbox"
              accessibilityState={{ checked }}
              onPress={() => toggleCategory(row.id)}
              style={styles.row}
            >
              <View
                style={[
                  styles.checkbox,
                  { borderColor: row.color },
                  checked && { backgroundColor: row.color },
                ]}
              >
                {checked ? <Text style={styles.checkmark}>✓</Text> : null}
              </View>

              <Text style={[styles.rowName, !checked && styles.rowNameOff]}>{row.name}</Text>
              <Text style={styles.rowCount}>{count}건</Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.background,
    flex: 1,
  },
  header: {
    alignItems: 'flex-end',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  headerLeft: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
  },
  eyebrow: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 2,
  },
  title: {
    color: colors.text,
    fontSize: 26,
    fontWeight: '700',
    marginTop: 4,
  },
  toggleAll: {
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  toggleAllLabel: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '600',
  },
  hint: {
    color: colors.muted,
    fontSize: 13,
    paddingHorizontal: 16,
    paddingTop: 10,
  },
  list: {
    padding: 16,
  },
  row: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 12,
    flexDirection: 'row',
    marginBottom: 10,
    padding: 16,
  },
  checkbox: {
    alignItems: 'center',
    borderRadius: 6,
    borderWidth: 2,
    height: 22,
    justifyContent: 'center',
    width: 22,
  },
  checkmark: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '900',
  },
  rowName: {
    color: colors.text,
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 12,
  },
  rowNameOff: {
    color: colors.muted,
  },
  rowCount: {
    color: colors.muted,
    fontSize: 13,
  },
});
