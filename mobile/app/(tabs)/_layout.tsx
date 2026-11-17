import { Tabs } from 'expo-router';

import { AssistantIcon, CalendarIcon, CategoryIcon, DayIcon } from '@/components/TabIcons';
import { colors } from '@/theme';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: '달력',
          tabBarIcon: ({ color }) => <CalendarIcon color={color} />,
        }}
      />
      <Tabs.Screen
        name="day"
        options={{
          title: '일',
          tabBarIcon: ({ color }) => <DayIcon color={color} />,
        }}
      />
      <Tabs.Screen
        name="categories"
        options={{
          title: '카테고리',
          tabBarIcon: ({ color }) => <CategoryIcon color={color} />,
        }}
      />
      <Tabs.Screen
        name="assistant"
        options={{
          title: '도우미',
          tabBarIcon: ({ color }) => <AssistantIcon color={color} />,
        }}
      />
    </Tabs>
  );
}
