// 출입증 — 로그인하고 승인된 사용자에게만 준다. 로그아웃하면 거둔다. (이유와 방식은 _gate.js)
import { guard, bearer } from './_guard.js';
import { COOKIE, HOURS, gateSecret, issue } from './_gate.js';

const cookie = (value, age) => `${COOKIE}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${age}`;
export async function forward({ method, token, fetchImpl, env = process.env }) {
  if (method === 'DELETE') return { status: 200, cookie: cookie('', 0), body: { ok: true } };
  if (method !== 'POST') return { status: 405, body: { error: { message: 'POST만 받는다' } } };
  const secret = gateSecret(env);
  if (!secret) return { status: 503, body: { error: { message: '서버에 출입증을 만들 키가 없다. 관리자에게 알려 주세요.' } } };
  const g = await guard({ token, fetchImpl });
  if (!g.ok || !g.user) return { status: g.status || 401, body: { error: { message: g.message || '로그인이 필요하다' } } };
  return { status: 200, cookie: cookie(await issue(g.user.id, secret), HOURS * 3600), body: { ok: true } };
}
export default async function handler(req, res) {
  const out = await forward({ method: req.method, token: bearer(req.headers) });
  if (out.cookie) res.setHeader('Set-Cookie', out.cookie);
  res.status(out.status).setHeader('Cache-Control', 'no-store').json(out.body);
}
