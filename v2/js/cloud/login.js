// 로그인과 출입증. 이 폴더(js/cloud)는 로그인 전에도 열린다 — 방법론이나 프롬프트를 여기에 두지 않는다.
import { CLOUD } from './config.js';
import { canUse } from './supabase.js';
import { h, field } from './dom.js';

/** 로그인 화면 — 로그인 · 가입 · 승인 대기. 쓸 수 있게 되면 닫힌다 */
export function enter(cloud) {
  return new Promise((resolve) => {
    let me = null;
    const draft = { mode: 'login', email: '', password: '', name: '', msg: '', busy: false };
    const close = () => { document.getElementById('gate')?.remove(); resolve(me); };
    const check = async () => {
      if (!cloud.user || !(await cloud.token())) { draft.mode = draft.mode === 'signup' || draft.mode === 'sent' ? draft.mode : 'login'; return paint(); }
      try { me = await cloud.profile(); } catch (e) { draft.msg = e.message; draft.mode = 'login'; return paint(); }
      if (!me) { draft.msg = '프로필을 찾을 수 없습니다. 관리자에게 알려 주세요.'; draft.mode = 'login'; return paint(); }
      if (!canUse(me.role)) { draft.mode = 'pending'; return paint(); }
      close();
    };
    const submit = async (e) => {
      e.preventDefault(); if (draft.busy) return;
      const email = draft.email.trim().toLowerCase();
      if (!email.endsWith(`@${CLOUD.domain}`)) { draft.msg = `회사 메일(@${CLOUD.domain})만 쓸 수 있습니다.`; return paint(); }
      if (draft.password.length < 8) { draft.msg = '비밀번호는 8자 이상으로 정해 주세요.'; return paint(); }
      draft.busy = true; draft.msg = ''; paint();
      try {
        if (draft.mode === 'signup') { const r = await cloud.signUp(email, draft.password, draft.name); draft.busy = false; if (!r.confirmed) { draft.mode = 'sent'; return paint(); } }
        else await cloud.signIn(email, draft.password);
        draft.busy = false; await check();
      } catch (err) { draft.busy = false; draft.msg = err.message; paint(); }
    };
    const input = (key, attrs) => h('input', { value: draft[key], ...attrs, oninput: (e) => { draft[key] = e.target.value; } });
    function paint() {
      const m = draft.mode;
      const box = m === 'pending' ? [
        h('h1', null, '승인을 기다리는 중입니다'),
        h('p', { class: 'note' }, `${me.email} 로 가입했습니다. 관리자가 승인하면 쓸 수 있습니다. 승인을 요청할 때 본인 메일 주소를 관리자에게 직접 알려 주세요.`),
        h('div', { class: 'row' }, h('button', { class: 'btn go', type: 'button', onclick: check }, '다시 확인'), h('button', { class: 'btn', type: 'button', onclick: async () => { await cloud.signOut(); me = null; draft.mode = 'login'; paint(); } }, '로그아웃')),
      ] : m === 'sent' ? [
        h('h1', null, '확인 메일을 보냈습니다'),
        h('p', { class: 'note' }, `${draft.email} 로 온 메일의 링크를 누른 뒤 로그인해 주세요. 로그인하면 관리자 승인을 기다립니다.`),
        h('div', { class: 'row' }, h('button', { class: 'btn go', type: 'button', onclick: () => { draft.mode = 'login'; draft.msg = ''; paint(); } }, '로그인으로')),
      ] : [
        h('h1', null, m === 'signup' ? '가입' : '로그인'),
        h('p', { class: 'note' }, m === 'signup' ? `회사 메일(@${CLOUD.domain})로 가입합니다. 관리자가 승인하면 쓸 수 있습니다.` : 'THE FROM BRAIN은 승인된 사용자만 씁니다.'),
        h('form', { class: 'gate-form', onsubmit: submit },
          m === 'signup' ? field('이름', input('name', { type: 'text', id: 'gate-name', autocomplete: 'name', required: true })) : null,
          field('회사 메일', input('email', { type: 'email', id: 'gate-email', autocomplete: 'username', placeholder: `이름@${CLOUD.domain}`, required: true })),
          field('비밀번호', input('password', { type: 'password', id: 'gate-password', autocomplete: m === 'signup' ? 'new-password' : 'current-password', required: true })),
          draft.msg ? h('p', { class: 'gate-msg', role: 'alert' }, draft.msg) : null,
          h('div', { class: 'row' }, h('button', { class: 'btn go', type: 'submit', disabled: draft.busy }, draft.busy ? '확인하는 중' : m === 'signup' ? '가입하기' : '로그인'),
            h('button', { class: 'btn', type: 'button', onclick: () => { draft.mode = m === 'signup' ? 'login' : 'signup'; draft.msg = ''; paint(); } }, m === 'signup' ? '이미 가입했다' : '처음이라 가입한다'))),
      ];
      const gate = document.getElementById('gate') || document.body.appendChild(h('div', { id: 'gate', class: 'gate' }));
      gate.replaceChildren(h('div', { class: 'gate-box' }, h('p', { class: 'gate-brand' }, 'THE FROM BRAIN'), box));
    }
    // 확인 메일의 링크를 누르고 돌아왔으면 그대로 로그인한다
    const hash = location.hash;
    if (/access_token=|error_description=/.test(hash)) {
      history.replaceState(null, '', location.pathname + location.search);
      cloud.adoptHash(hash).catch((e) => { draft.msg = e.message; }).finally(check);
    } else check();
  });
}

/** 출입증 받기 — 승인된 로그인을 서버가 확인하고 쿠키로 준다. 이것이 있어야 나머지 파일이 내려온다 */
export async function openPass(cloud) {
  const r = await fetch('/api/session', { method: 'POST', headers: { Authorization: `Bearer ${await cloud.token()}` } });
  if (!r.ok) { const j = await r.json().catch(() => null); throw new Error(j?.error?.message || '출입증을 받지 못했습니다.'); }
}
export const closePass = () => fetch('/api/session', { method: 'DELETE' }).catch(() => {});
