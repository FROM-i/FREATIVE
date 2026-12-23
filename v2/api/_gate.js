// 로그인 전에는 프롬프트 · 방법론 · 엔진 파일을 내려보내지 않는다.
//   승인된 사용자가 로그인하면 api/session.js가 출입증(서명한 쿠키)을 주고, middleware.js가 파일마다 출입증을 본다.
//   서명 열쇠는 서버 환경 변수에서 만든다. BRAIN_GATE_SECRET을 넣으면 그것을, 없으면 서버의 API 키에서 뽑아 쓴다(키 자체는 쿠키에 들어가지 않는다).
export const COOKIE = 'brain_gate';
export const HOURS = 12;
const enc = new TextEncoder();
export const gateSecret = (env = process.env) => env.BRAIN_GATE_SECRET || env.ANTHROPIC_API_KEY || env.OPENAI_API_KEY || '';
const keyOf = (secret, use) => crypto.subtle.importKey('raw', enc.encode(`the-from-brain:gate:${secret}`), { name: 'HMAC', hash: 'SHA-256' }, false, [use]);
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const unhex = (s) => (/^[0-9a-f]{64}$/.test(s) ? Uint8Array.from(s.match(/../g), (x) => parseInt(x, 16)) : null);

export async function issue(uid, secret, now = Date.now()) {
  const body = `${uid}.${now + HOURS * 3600e3}`;
  return `${body}.${hex(await crypto.subtle.sign('HMAC', await keyOf(secret, 'sign'), enc.encode(body)))}`;
}
export async function valid(pass, secret, now = Date.now()) {
  const [uid, exp, sig, more] = String(pass || '').split('.'); const mac = unhex(sig || '');
  if (!secret || !uid || more !== undefined || !mac || !/^\d+$/.test(exp || '') || Number(exp) < now) return false;
  return crypto.subtle.verify('HMAC', await keyOf(secret, 'verify'), mac, enc.encode(`${uid}.${exp}`));
}
export const passFrom = (cookie) => (String(cookie || '').split(/;\s*/).find((x) => x.startsWith(`${COOKIE}=`)) || '').slice(COOKIE.length + 1);

/** 로그인하지 않아도 열리는 것 — 로그인 화면에 필요한 것뿐이다. 여기에 없는 것은 모두 닫혀 있다 */
const OPEN = new Set(['/', '/index', '/index.html', '/favicon.ico', '/api/claude', '/api/llm', '/api/research', '/api/session']);
export const isOpen = (path) => !/[%\\]|\/\//.test(path) && (OPEN.has(path) || /^\/(css|fonts|js\/cloud)\/[\w.-]+$/.test(path));
