import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AccountLinkTab } from '@/components/AccountLinkTab';
import { AccountManageTab } from '@/components/AccountManageTab';
import { IntroduceScreen } from '@/components/IntroduceScreen';
import { SidePanel } from '@/components/SidePanel';
import { SessionProvider, useSession } from '@/session/SessionProvider';
import { CalendarProvider } from '@/store/calendar';
import { colors } from '@/theme';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      {/* 첫 진입 선택은 달력 상태보다 바깥에서 읽어, 소개 중에는 탭을 올리지 않는다. */}
      <SessionProvider>
        <CalendarProvider>
          <AppShell />
          <StatusBar style="dark" />
        </CalendarProvider>
      </SessionProvider>
    </SafeAreaProvider>
  );
}

/** 저장된 시작 방법이 없으면 소개를, 있으면 캘린더를 보여 준다. */
function AppShell() {
  const { status, isLinkTabOpen, isAccountTabOpen } = useSession();

  // 저장소를 읽기 전에는 소개가 깜빡이지 않도록 같은 배경만 둔다.
  if (status === 'loading') {
    return <View style={{ backgroundColor: colors.background, flex: 1 }} />;
  }

  // 처음 진입이면 슬라이드 소개에서 게스트 또는 이메일 연동을 고른 뒤에만 앱으로 들어간다.
  if (status === 'intro') {
    return <IntroduceScreen />;
  }

  return (
    <>
      <Stack screenOptions={{ headerShown: false }} />
      {/* 탭바까지 덮도록 네비게이터 위에 겹쳐 둔다. */}
      <SidePanel />
      {/* 게스트의 로그인·계정 관리는 연동 화면을 연다. */}
      {isLinkTabOpen ? <AccountLinkTab /> : null}
      {/* 로그인된 계정의 계정 관리는 설정 창을 연다. */}
      {isAccountTabOpen ? <AccountManageTab /> : null}
    </>
  );
}
