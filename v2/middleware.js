// 문 — 모든 주소를 먼저 본다. 로그인 화면에 필요한 것만 열려 있고, 나머지는 출입증이 있어야 내려간다. (api/_gate.js)
import { isOpen, valid, passFrom, gateSecret } from './api/_gate.js';

export default async function middleware(request) {
  if (isOpen(new URL(request.url).pathname)) return undefined;
  const secret = gateSecret();
  if (await valid(passFrom(request.headers.get('cookie')), secret)) return undefined;
  return new Response(secret ? '로그인이 필요합니다.' : '서버에 출입증 키가 없습니다. 관리자에게 알려 주세요.', { status: 401, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'X-Brain-Gate': secret ? 'closed' : 'no-key' } });
}
