import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useSession } from '@/session/SessionProvider';
import { colors } from '@/theme';

/** 로컬 파트와 도메인이 있는 주소만 계정 연동으로 받는다. */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * 게스트의 로그인 버튼과 계정 관리 버튼이 여는 연동 화면.
 * 이메일을 저장하면 세션이 바뀌고, 사이드 패널의 계정 표시도 함께 바뀐다.
 */
export function AccountLinkTab() {
  const { session, linkWithEmail, closeLinkTab } = useSession();
  const linked = session?.kind === 'email' ? session : null;

  const [name, setName] = useState(linked?.name ?? '');
  const [email, setEmail] = useState(linked?.email ?? '');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  /** 이메일 형식을 확인한 뒤 이 기기에 계정을 연동한다. */
  const handleLink = async () => {
    if (pending) {
      return;
    }

    const trimmedEmail = email.trim();
    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setError('이메일 형식을 확인해 주세요.');
      return;
    }

    setError(null);
    setPending(true);
    try {
      await linkWithEmail({ email: trimmedEmail, name });
      // 연동이 끝나면 캘린더로 돌아가 바뀐 계정을 사이드 패널에서 보게 한다.
      closeLinkTab();
    } catch {
      setError('계정을 저장하지 못했습니다. 다시 시도해 주세요.');
      setPending(false);
    }
  };

  return (
    <View style={styles.overlay}>
      <SafeAreaView edges={['top', 'bottom']} style={styles.screen}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.screen}
        >
          {/* 연동 탭 헤더. 닫기는 계정을 바꾸지 않고 캘린더로 돌아간다. */}
          <View style={styles.header}>
            <View>
              <Text style={styles.kicker}>계정</Text>
              <Text style={styles.title}>계정 연동</Text>
            </View>
            <Pressable
              accessibilityLabel="연동 화면 닫기"
              accessibilityRole="button"
              onPress={closeLinkTab}
              style={styles.closeButton}
            >
              <Text style={styles.closeLabel}>닫기</Text>
            </Pressable>
          </View>

          <View style={styles.body}>
            <Text style={styles.bodyText}>
              {linked
                ? '연동된 이메일을 바꿀 수 있습니다. 바꾼 계정은 이 기기에 저장됩니다.'
                : '이메일로 계정을 연동하면 이 기기에 저장되고, 게스트 대신 그 계정으로 앱을 사용합니다.'}
            </Text>

            <Text style={styles.formLabel}>이름 (선택)</Text>
            <TextInput
              accessibilityLabel="이름"
              autoComplete="name"
              onChangeText={setName}
              placeholder="표시 이름"
              placeholderTextColor={colors.muted}
              style={styles.input}
              value={name}
            />

            <Text style={styles.formLabel}>이메일</Text>
            <TextInput
              accessibilityLabel="이메일"
              autoCapitalize="none"
              autoComplete="email"
              autoCorrect={false}
              keyboardType="email-address"
              onChangeText={(value) => {
                setEmail(value);
                setError(null);
              }}
              onSubmitEditing={handleLink}
              placeholder="name@example.com"
              placeholderTextColor={colors.muted}
              style={styles.input}
              value={email}
            />

            {error !== null ? <Text style={styles.error}>{error}</Text> : null}

            <Pressable
              accessibilityRole="button"
              disabled={pending}
              onPress={handleLink}
              style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}
            >
              <Text style={styles.primaryLabel}>{pending ? '연동 중' : '연동하기'}</Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  // 사이드 패널과 탭바 위에 올려, 어느 버튼에서 열어도 연동 화면이 보이게 한다.
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.background,
    zIndex: 20,
  },
  screen: {
    flex: 1,
  },
  header: {
    alignItems: 'center',
    borderBottomColor: colors.border,
    borderBottomWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  kicker: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
  },
  title: {
    color: colors.text,
    fontSize: 24,
    fontWeight: '700',
    marginTop: 4,
  },
  closeButton: {
    borderColor: colors.border,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  closeLabel: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  body: {
    alignSelf: 'center',
    maxWidth: 440,
    paddingHorizontal: 20,
    paddingTop: 24,
    width: '100%',
  },
  bodyText: {
    color: colors.muted,
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 20,
  },
  formLabel: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
    marginTop: 8,
  },
  input: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 12,
    borderWidth: 1,
    color: colors.text,
    fontSize: 16,
    marginBottom: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  error: {
    color: colors.accent,
    fontSize: 13,
    marginBottom: 8,
  },
  primaryButton: {
    alignItems: 'center',
    backgroundColor: colors.accent,
    borderRadius: 12,
    marginTop: 8,
    paddingVertical: 14,
  },
  primaryLabel: {
    color: colors.surface,
    fontSize: 16,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.82,
  },
});
