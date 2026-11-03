import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';

const envText = readFileSync(new URL('./.env', import.meta.url), 'utf8');

function env(name) {
  const match = envText.match(new RegExp(`^\\s*${name}=(.*)$`, 'm'));
  if (!match) {
    throw new Error(`missing ${name}`);
  }
  return match[1].trim().replace(/^["']|["']$/g, '');
}

const supabaseUrl = env('SUPABASE_URL');
const serviceKey = env('SUPABASE_SERVICE_ROLE_KEY');

function send(response, status, body) {
  const raw = JSON.stringify(body);
  response.writeHead(status, {
    'access-control-allow-origin': '*',
    'access-control-allow-headers': 'content-type',
    'access-control-allow-methods': 'GET,POST,OPTIONS',
    'content-type': 'application/json; charset=utf-8',
  });
  response.end(raw);
}

function readBody(request) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    request.on('data', (chunk) => chunks.push(chunk));
    request.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8');
        resolve(text.length === 0 ? {} : JSON.parse(text));
      } catch (error) {
        reject(error);
      }
    });
    request.on('error', reject);
  });
}

function loginEmail(id) {
  const trimmed = String(id ?? '').trim();
  if (trimmed.includes('@')) {
    return trimmed;
  }
  return `${trimmed}@example.com`;
}

async function supabase(method, target, body) {
  const response = await fetch(`${supabaseUrl}${target}`, {
    method,
    headers: {
      apikey: serviceKey,
      authorization: `Bearer ${serviceKey}`,
      'content-type': 'application/json',
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    redirect: 'manual',
  });
  const text = await response.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }
  return { status: response.status, json, location: response.headers.get('location') };
}

function profileFromUser(user, fallbackEmail) {
  const metadata = user?.user_metadata ?? {};
  const name = metadata.full_name || metadata.name || null;
  return {
    email: user?.email || fallbackEmail,
    name: typeof name === 'string' && name.length > 0 ? name : null,
  };
}

const server = createServer(async (request, response) => {
  if (request.method === 'OPTIONS') {
    send(response, 204, {});
    return;
  }

  const url = new URL(request.url ?? '/', 'http://127.0.0.1:8787');

  try {
    if (request.method === 'POST' && url.pathname === '/login') {
      const body = await readBody(request);
      const email = loginEmail(body.id);
      if (email.length === 0 || typeof body.password !== 'string' || body.password.length === 0) {
        send(response, 400, { message: '아이디와 비밀번호를 입력해 주세요.' });
        return;
      }

      const result = await supabase('POST', '/auth/v1/token?grant_type=password', {
        email,
        password: body.password,
      });
      if (result.status !== 200 || !result.json?.user) {
        send(response, 401, { message: '아이디 또는 비밀번호가 올바르지 않습니다.' });
        return;
      }

      send(response, 200, profileFromUser(result.json.user, email));
      return;
    }

    if (request.method === 'POST' && url.pathname === '/signup') {
      const body = await readBody(request);
      const email = String(body.email ?? '').trim();
      const password = String(body.password ?? '');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        send(response, 400, { message: '이메일 형식을 확인해 주세요.' });
        return;
      }
      if (password.length < 6) {
        send(response, 400, { message: '비밀번호는 6자 이상이어야 합니다.' });
        return;
      }

      const created = await supabase('POST', '/auth/v1/admin/users', {
        email,
        password,
        email_confirm: true,
        user_metadata: { name: email.split('@')[0] },
      });
      if (!created.json?.id) {
        const message = String(created.json?.msg || created.json?.message || '').toLowerCase();
        const exists = created.status === 422 || message.includes('already') || message.includes('exists');
        send(response, exists ? 409 : 502, {
          message: exists ? '이미 가입된 이메일입니다.' : '가입을 완료하지 못했습니다.',
        });
        return;
      }

      send(response, 201, profileFromUser(created.json, email));
      return;
    }

    if (request.method === 'GET' && url.pathname === '/google') {
      const redirectTo = url.searchParams.get('redirect_to') ?? '';
      if (!/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/.*)?$/.test(redirectTo)) {
        send(response, 400, { message: '돌아올 주소가 허용되지 않습니다.' });
        return;
      }

      const started = await supabase(
        'GET',
        `/auth/v1/authorize?provider=google&redirect_to=${encodeURIComponent(redirectTo)}`
      );
      if (!started.location) {
        send(response, 502, { message: '구글 로그인을 시작하지 못했습니다.' });
        return;
      }

      response.writeHead(302, { location: started.location });
      response.end();
      return;
    }

    send(response, 404, { message: '없는 주소입니다.' });
  } catch {
    send(response, 500, { message: '로그인 서버에서 오류가 났습니다.' });
  }
});

server.listen(8787, '127.0.0.1');
