/** 서비스 롤 키를 앱에 넣지 않도록, 로컬 인증 프록시만 호출한다. */
const AUTH_API = 'http://127.0.0.1:8787';

export type AuthProfile = {
  email: string;
  name: string | null;
};

/** 아이디에 @가 없으면 테스트 계정의 이메일 도메인을 붙인다. */
export function loginEmailFromId(id: string): string {
  const trimmed = id.trim();
  if (trimmed.includes('@')) {
    return trimmed;
  }
  return `${trimmed}@example.com`;
}

/** 아이디와 비밀번호로 Supabase 로그인 결과를 받는다. */
export async function requestLogin(id: string, password: string): Promise<AuthProfile> {
  return postAuth('/login', { id, password });
}

/** 이메일과 비밀번호로 새 Auth 계정을 만든다. */
export async function requestEmailSignup(email: string, password: string): Promise<AuthProfile> {
  return postAuth('/signup', { email, password });
}

/** 구글 로그인으로 넘어가는 로컬 프록시 주소. 돌아온 주소만 허용한다. */
export function googleLoginUrl(redirectTo: string): string {
  return `${AUTH_API}/google?redirect_to=${encodeURIComponent(redirectTo)}`;
}

/** 구글이 돌려준 주소 해시에서 로그인 프로필을 읽고, 해시는 지운다. */
export function takeGoogleRedirectProfile(): AuthProfile | null {
  if (typeof window === 'undefined') {
    return null;
  }

  const hash = window.location.hash.startsWith('#') ? window.location.hash.slice(1) : '';
  if (!hash.includes('access_token=')) {
    return null;
  }

  const token = new URLSearchParams(hash).get('access_token');
  // history state를 비우면 라우터가 해시가 있는 처음 주소로 되돌린다.
  window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
  if (token === null) {
    return null;
  }

  return profileFromAccessToken(token);
}

async function postAuth(path: string, body: Record<string, string>): Promise<AuthProfile> {
  let response: Response;
  try {
    response = await fetch(`${AUTH_API}${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error('로그인 서버에 연결하지 못했습니다.');
  }

  const payload = (await response.json().catch(() => null)) as { email?: unknown; name?: unknown; message?: unknown } | null;
  if (!response.ok) {
    throw new Error(typeof payload?.message === 'string' ? payload.message : '요청을 처리하지 못했습니다.');
  }

  if (typeof payload?.email !== 'string') {
    throw new Error('계정 정보를 받지 못했습니다.');
  }

  const name = typeof payload.name === 'string' ? repairUtf8Mojibake(payload.name).trim() : '';
  return {
    email: payload.email,
    name: name.length > 0 ? name : null,
  };
}

function profileFromAccessToken(token: string): AuthProfile | null {
  const part = token.split('.')[1];
  if (!part) {
    return null;
  }

  try {
    const json = decodeJwtJson(part) as { email?: unknown; user_metadata?: { name?: unknown; full_name?: unknown } };
    if (typeof json.email !== 'string' || json.email.length === 0) {
      return null;
    }

    const metadataName = json.user_metadata?.full_name ?? json.user_metadata?.name;
    const name = typeof metadataName === 'string' ? repairUtf8Mojibake(metadataName).trim() : '';
    return {
      email: json.email,
      name: name.length > 0 ? name : null,
    };
  } catch {
    return null;
  }
}

/** JWT 본문은 UTF-8이다. atob 결과만 파싱하면 한글 이름이 라틴 문자로 깨진다. */
function decodeJwtJson(part: string): unknown {
  const padded = part.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return JSON.parse(new TextDecoder('utf-8').decode(bytes));
}

/**
 * UTF-8 바이트를 한 글자씩 라틴 문자로 저장한 이름을 한글로 되돌린다.
 * 이미 올바른 한글이면 그대로 둔다.
 */
export function repairUtf8Mojibake(value: string): string {
  const codes = [...value].map((char) => char.charCodeAt(0));
  if (codes.some((code) => code > 255)) {
    return value;
  }

  try {
    const decoded = new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(codes));
    if (decoded !== value && /[\uac00-\ud7a3]/.test(decoded)) {
      return decoded;
    }
  } catch {
    return value;
  }

  return value;
}
