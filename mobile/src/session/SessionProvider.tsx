import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { requestEmailSignup, requestLogin, takeGoogleRedirectProfile } from '@/session/authApi';
import { recordUsage } from '@/session/accountStore';
import { loadEntrySession, saveEntrySession, type EntrySession } from '@/session/storage';

/** 저장소를 확인하기 전, 소개를 보여줄 때, 캘린더로 들어간 뒤. */
type SessionStatus = 'loading' | 'intro' | 'ready';

type SessionContextValue = {
  /** 루트 레이아웃이 어떤 화면을 올릴지 정하는 상태. */
  status: SessionStatus;
  /** 이번 기기에 남아 있는 시작 방법. 소개 중에는 null. */
  session: EntrySession | null;
  /** 계정 없이 캘린더를 연다. */
  enterAsGuest: () => Promise<void>;
  /** 이메일로 계정을 연동한 뒤 캘린더를 연다. */
  linkWithEmail: (input: { email: string; name: string }) => Promise<void>;
  /** 아이디와 비밀번호로 기존 계정에 로그인한다. */
  signInWithId: (input: { id: string; password: string }) => Promise<void>;
  /** 이메일과 비밀번호로 새 계정을 만들고 로그인한다. */
  signUpWithEmail: (input: { email: string; password: string }) => Promise<void>;
  /** 로그인된 계정의 이름이나 비밀번호를 바꾼다. */
  updateLinkedAccount: (patch: { name?: string; password?: string | null }) => Promise<void>;
  /** 로그아웃하면 소개로 돌아가지 않고 게스트 상태로 남긴다. */
  signOutToGuest: () => Promise<void>;
  /** 게스트의 로그인·계정 관리가 여는 연동 화면. */
  isLinkTabOpen: boolean;
  openLinkTab: () => void;
  closeLinkTab: () => void;
  /** 로그인된 계정의 계정 관리 창. */
  isAccountTabOpen: boolean;
  openAccountTab: () => void;
  closeAccountTab: () => void;
};

const SessionContext = createContext<SessionContextValue | null>(null);

/** 첫 진입 소개와 이후 실행에서 쓸 계정 선택을 앱 전체에 제공한다. */
export function SessionProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<SessionStatus>('loading');
  const [session, setSession] = useState<EntrySession | null>(null);
  // 게스트의 로그인·계정 관리가 같은 연동 화면을 띄우도록 앱 전체에서 연다.
  const [isLinkTabOpen, setIsLinkTabOpen] = useState(false);
  // 로그인된 계정 관리만 설정 창을 연다.
  const [isAccountTabOpen, setIsAccountTabOpen] = useState(false);

  /** 세션을 저장하고 바로 캘린더 트리로 넘어간다. */
  const commit = useCallback(async (next: EntrySession) => {
    await saveEntrySession(next);
    setSession(next);
    setStatus('ready');
  }, []);

  // 앱이 켜질 때 한 번만 읽어, 이미 고른 사용자는 소개를 보지 않게 한다.
  useEffect(() => {
    let cancelled = false;

    loadEntrySession().then((saved) => {
      if (cancelled) {
        return;
      }

      const googleProfile = takeGoogleRedirectProfile();
      if (googleProfile !== null) {
        void commit({
          kind: 'email',
          email: googleProfile.email,
          name: googleProfile.name,
          password: null,
        }).then(() => recordUsage('구글 로그인').catch(() => undefined));
        return;
      }

      setSession(saved);
      setStatus(saved === null ? 'intro' : 'ready');
    });

    return () => {
      cancelled = true;
    };
  }, [commit]);

  const enterAsGuest = useCallback(async () => {
    await commit({ kind: 'guest' });
  }, [commit]);

  const linkWithEmail = useCallback(
    async (input: { email: string; name: string }) => {
      const email = input.email.trim();
      const name = input.name.trim();

      // 화면에서 한 번 걸러도, 빈 주소는 계정으로 남기지 않는다.
      if (email.length === 0) {
        throw new Error('이메일이 필요합니다.');
      }

      await commit({
        kind: 'email',
        email,
        name: name.length === 0 ? null : name,
        password: null,
      });
      // 기록에 실패해도 연동 자체는 끝난 상태이므로 앱 진입을 되돌리지 않는다.
      await recordUsage('이메일 계정 연동').catch(() => undefined);
    },
    [commit]
  );

  const signInWithId = useCallback(
    async (input: { id: string; password: string }) => {
      const profile = await requestLogin(input.id, input.password);
      await commit({
        kind: 'email',
        email: profile.email,
        name: profile.name,
        password: null,
      });
      await recordUsage('로그인').catch(() => undefined);
    },
    [commit]
  );

  const signUpWithEmail = useCallback(
    async (input: { email: string; password: string }) => {
      const profile = await requestEmailSignup(input.email, input.password);
      await commit({
        kind: 'email',
        email: profile.email,
        name: profile.name,
        password: null,
      });
      await recordUsage('이메일 가입').catch(() => undefined);
    },
    [commit]
  );

  const updateLinkedAccount = useCallback(
    async (patch: { name?: string; password?: string | null }) => {
      if (session?.kind !== 'email') {
        throw new Error('로그인이 필요합니다.');
      }

      await commit({
        kind: 'email',
        email: session.email,
        name: patch.name === undefined ? session.name : patch.name.trim() || null,
        password: patch.password === undefined ? session.password : patch.password,
      });
    },
    [commit, session]
  );

  const signOutToGuest = useCallback(async () => {
    // 게스트로 바꾸기 전에 남겨, 다음 로그인에서 사용 내역에 보이게 한다.
    await recordUsage('로그아웃').catch(() => undefined);
    setIsLinkTabOpen(false);
    setIsAccountTabOpen(false);
    await commit({ kind: 'guest' });
  }, [commit]);

  const openLinkTab = useCallback(() => setIsLinkTabOpen(true), []);
  const closeLinkTab = useCallback(() => setIsLinkTabOpen(false), []);
  const openAccountTab = useCallback(() => setIsAccountTabOpen(true), []);
  const closeAccountTab = useCallback(() => setIsAccountTabOpen(false), []);

  const value = useMemo<SessionContextValue>(
    () => ({
      status,
      session,
      enterAsGuest,
      linkWithEmail,
      signInWithId,
      signUpWithEmail,
      updateLinkedAccount,
      signOutToGuest,
      isLinkTabOpen,
      openLinkTab,
      closeLinkTab,
      isAccountTabOpen,
      openAccountTab,
      closeAccountTab,
    }),
    [
      status,
      session,
      enterAsGuest,
      linkWithEmail,
      signInWithId,
      signUpWithEmail,
      updateLinkedAccount,
      signOutToGuest,
      isLinkTabOpen,
      openLinkTab,
      closeLinkTab,
      isAccountTabOpen,
      openAccountTab,
      closeAccountTab,
    ]
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

/** 소개 화면과 루트 게이트가 같은 세션 상태를 읽도록 한다. */
export function useSession(): SessionContextValue {
  const context = useContext(SessionContext);
  if (context === null) {
    throw new Error('useSession must be used inside SessionProvider');
  }
  return context;
}
