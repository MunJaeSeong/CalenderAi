import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { SidePanel } from '@/components/SidePanel';
import { CalendarProvider } from '@/store/calendar';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <CalendarProvider>
        <Stack screenOptions={{ headerShown: false }} />
        {/* 탭바까지 덮도록 네비게이터 위에 겹쳐 둔다. */}
        <SidePanel />
        <StatusBar style="dark" />
      </CalendarProvider>
    </SafeAreaProvider>
  );
}
