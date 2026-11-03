import { useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CloseButton } from '@/components/CloseButton';
import { googleLoginUrl } from '@/session/authApi';
import { useSession } from '@/session/SessionProvider';
import { colors } from '@/theme';

/** 로컬 파트와 도메인이 있는 주소만 가입 이메일로 받는다. */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Google 워드마크의 글자 색. 왼쪽부터 파랑, 빨강, 노랑, 파랑, 초록, 빨강. */
const GOOGLE_LETTERS = [
  { char: 'G', color: '#4285F4' },
  { char: 'o', color: '#EA4335' },
  { char: 'o', color: '#FBBC05' },
  { char: 'g', color: '#4285F4' },
  { char: 'l', color: '#34A853' },
  { char: 'e', color: '#EA4335' },
] as const;

type SignupStep = 'choices' | 'email';

/** Google 글자는 공식 색으로 두고, 뒤 문구는 앱 글자색으로 잇는다. */
function GooglePhrase({ suffix }: { suffix: string }) {
  return (
    <Text style={styles.googleLabel}>
      {GOOGLE_LETTERS.map((letter) => (
        <Text key={`${letter.char}-${letter.color}`} style={{ color: letter.color }}>
          {letter.char}
        </Text>
      ))}
      <Text style={styles.googleRest}>{suffix}</Text>
    </Text>
  );
}

/**
 * 로그인 버튼이 여는 화면.
 * 위에는 아이디 또는 이메일과 비밀번호, 가운데 구분선,
 * 그 아래에는 회원가입 문구와 구글 로그인을 둔다.
 */
export function AccountLinkTab() {
  const { closeLinkTab, signInWithId, signUpWithEmail } = useSession();
  const [id, setId] = useState('');
  const [password, setPassword] = useState('');
  const [signupOpen, setSignupOpen] = useState(false);
  const [signupStep, setSignupStep] = useState<SignupStep>('choices');
  const [email, setEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupPasswordAgain, setSignupPasswordAgain] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  /** 입력값을 지우고 로그인 화면만 남긴다. */
  const resetSignup = () => {
    setSignupOpen(false);
    setSignupStep('choices');
    setEmail('');
    setSignupPassword('');
    setSignupPasswordAgain('');
    setError(null);
  };

  /** 아이디 또는 이메일과 비밀번호로 로그인한다. */
  const handleLogin = async () => {
    if (pending) {
      return;
    }
    if (id.trim().length === 0 || password.length === 0) {
      setError('아이디 또는 이메일과 비밀번호를 입력해 주세요.');
      return;
    }

    setError(null);
    setPending(true);
    try {
      await signInWithId({ id, password });
      closeLinkTab();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : '로그인하지 못했습니다.');
      setPending(false);
    }
  };

  /** 이메일과 비밀번호로 계정을 만든 뒤 바로 로그인한다. */
  const handleEmailSignup = async () => {
    if (pending) {
      return;
    }

    const trimmedEmail = email.trim();
    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setError('이메일 형식을 확인해 주세요.');
      return;
    }
    if (signupPassword.length < 6) {
      setError('비밀번호는 6자 이상이어야 합니다.');
      return;
    }
    if (signupPassword !== signupPasswordAgain) {
      setError('비밀번호 확인이 일치하지 않습니다.');
      return;
    }

    setError(null);
    setPending(true);
    try {
      await signUpWithEmail({ email: trimmedEmail, password: signupPassword });
      closeLinkTab();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : '가입하지 못했습니다.');
      setPending(false);
    }
  };

  /** 구글 계정 선택 화면으로 넘긴다. */
  const handleGoogle = () => {
    const redirectTo =
      Platform.OS === 'web' ? window.location.origin + window.location.pathname : 'http://localhost:8081';
    const url = googleLoginUrl(redirectTo);
    if (Platform.OS === 'web') {
      window.location.assign(url);
      return;
    }
    void Linking.openURL(url);
  };

  return (
    <View style={styles.overlay}>
      <SafeAreaView edges={['top', 'bottom']} style={styles.screen}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.screen}>
          <View style={styles.header}>
            <View>
              <Text style={styles.kicker}>계정</Text>
              <Text style={styles.title}>로그인</Text>
            </View>
            <CloseButton accessibilityLabel="로그인 화면 닫기" onPress={closeLinkTab} />
          </View>

          <View style={styles.top}>
            <View style={styles.form}>
              <Text style={styles.formLabel}>아이디 또는 이메일</Text>
              <TextInput
                accessibilityLabel="아이디 또는 이메일"
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                onChangeText={(value) => {
                  setId(value);
                  setError(null);
                }}
                placeholder="아이디 또는 이메일"
                placeholderTextColor={colors.muted}
                style={styles.input}
                value={id}
              />

              <Text style={styles.formLabel}>비밀번호</Text>
              <TextInput
                accessibilityLabel="비밀번호"
                autoCapitalize="none"
                onChangeText={(value) => {
                  setPassword(value);
                  setError(null);
                }}
                onSubmitEditing={() => {
                  void handleLogin();
                }}
                placeholder="비밀번호"
                placeholderTextColor={colors.muted}
                secureTextEntry
                style={styles.input}
                value={password}
              />

              {error !== null && !signupOpen ? <Text style={styles.error}>{error}</Text> : null}

              <Pressable
                accessibilityRole="button"
                disabled={pending}
                onPress={() => {
                  void handleLogin();
                }}
                style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}
              >
                <Text style={styles.primaryLabel}>{pending && !signupOpen ? '로그인 중' : '로그인'}</Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.rule} />

          <View style={styles.bottom}>
            <Pressable accessibilityRole="button" onPress={() => setSignupOpen(true)}>
              <Text style={styles.signupHint}>가입하지 않으셨나요?</Text>
            </Pressable>
            <Pressable
              accessibilityLabel="Google로 로그인"
              accessibilityRole="button"
              onPress={handleGoogle}
              style={({ pressed }) => [styles.googleButton, pressed && styles.pressed]}
            >
              <Image
                accessibilityIgnoresInvertColors
                source={require('../../assets/google-g.png')}
                style={styles.brandLogo}
              />
              <GooglePhrase suffix="로 로그인" />
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>

      {signupOpen ? (
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>회원가입</Text>
              <CloseButton accessibilityLabel="회원가입 닫기" onPress={resetSignup} />
            </View>

            {signupStep === 'choices' ? (
              <View style={styles.choiceList}>
                <Pressable
                  accessibilityLabel="Email로 가입하기"
                  accessibilityRole="button"
                  onPress={() => {
                    setError(null);
                    setSignupStep('email');
                  }}
                  style={({ pressed }) => [styles.choiceButton, pressed && styles.pressed]}
                >
                  <Image
                    accessibilityIgnoresInvertColors
                    source={require('../../assets/email-mark.png')}
                    style={styles.brandLogo}
                  />
                  <Text style={styles.googleRest}>Email로 가입하기</Text>
                </Pressable>
                <Pressable
                  accessibilityLabel="Google로 가입하기"
                  accessibilityRole="button"
                  onPress={handleGoogle}
                  style={({ pressed }) => [styles.choiceButton, pressed && styles.pressed]}
                >
                  <Image
                    accessibilityIgnoresInvertColors
                    source={require('../../assets/google-g.png')}
                    style={styles.brandLogo}
                  />
                  <GooglePhrase suffix="로 가입하기" />
                </Pressable>
              </View>
            ) : (
              <View>
                <Text style={styles.formLabel}>이메일</Text>
                <TextInput
                  accessibilityLabel="가입 이메일"
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="email-address"
                  onChangeText={(value) => {
                    setEmail(value);
                    setError(null);
                  }}
                  placeholder="name@example.com"
                  placeholderTextColor={colors.muted}
                  style={styles.input}
                  value={email}
                />
                <Text style={styles.formLabel}>비밀번호</Text>
                <TextInput
                  accessibilityLabel="가입 비밀번호"
                  autoCapitalize="none"
                  onChangeText={(value) => {
                    setSignupPassword(value);
                    setError(null);
                  }}
                  placeholder="6자 이상"
                  placeholderTextColor={colors.muted}
                  secureTextEntry
                  style={styles.input}
                  value={signupPassword}
                />
                <Text style={styles.formLabel}>비밀번호 확인</Text>
                <TextInput
                  accessibilityLabel="비밀번호 확인"
                  autoCapitalize="none"
                  onChangeText={(value) => {
                    setSignupPasswordAgain(value);
                    setError(null);
                  }}
                  placeholder="비밀번호 확인"
                  placeholderTextColor={colors.muted}
                  secureTextEntry
                  style={styles.input}
                  value={signupPasswordAgain}
                />
                {error !== null ? <Text style={styles.error}>{error}</Text> : null}
                <Pressable
                  accessibilityRole="button"
                  disabled={pending}
                  onPress={() => {
                    void handleEmailSignup();
                  }}
                  style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}
                >
                  <Text style={styles.primaryLabel}>{pending ? '가입 중' : '가입하기'}</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    setError(null);
                    setSignupStep('choices');
                  }}
                  style={styles.backButton}
                >
                  <Text style={styles.signupHint}>뒤로</Text>
                </Pressable>
              </View>
            )}
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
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
  top: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  form: {
    alignSelf: 'center',
    maxWidth: 440,
    width: '100%',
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
  rule: {
    backgroundColor: colors.border,
    height: 1,
    marginHorizontal: 20,
  },
  bottom: {
    alignItems: 'center',
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 28,
  },
  googleButton: {
    alignItems: 'center',
    alignSelf: 'center',
    borderColor: colors.border,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'center',
    marginTop: 18,
    maxWidth: 440,
    paddingVertical: 12,
    width: '100%',
  },
  brandLogo: {
    height: 20,
    width: 20,
  },
  googleLabel: {
    fontSize: 16,
    fontWeight: '700',
  },
  googleRest: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  signupHint: {
    color: colors.muted,
    fontSize: 13,
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    backgroundColor: 'rgba(32, 37, 34, 0.35)',
    justifyContent: 'center',
    padding: 20,
    zIndex: 30,
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 16,
    borderWidth: 1,
    maxWidth: 420,
    padding: 20,
    width: '100%',
  },
  modalHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  modalTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '700',
  },
  choiceList: {
    gap: 10,
  },
  choiceButton: {
    alignItems: 'center',
    borderColor: colors.border,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'center',
    paddingVertical: 12,
  },
  backButton: {
    alignItems: 'center',
    marginTop: 14,
  },
});
