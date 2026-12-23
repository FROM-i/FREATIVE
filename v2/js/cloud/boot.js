// 시작 — 로그인하고 출입증을 받은 뒤에 본 화면을 부른다. 로그인을 쓰지 않는 곳(내 컴퓨터 · 단일 파일)은 바로 부른다.
import { CLOUD, cloudOn } from './config.js';
import { createCloud } from './supabase.js';
import { h } from './dom.js';
import { enter, openPass } from './login.js';

async function boot() {
  if (cloudOn() && !/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) {
    const cloud = createCloud(CLOUD);
    await enter(cloud);
    await openPass(cloud);
  }
  await import('../app.js');
}
boot().catch((e) => {
  document.getElementById('gate')?.remove();
  document.body.append(h('div', { id: 'gate', class: 'gate' }, h('div', { class: 'gate-box' }, h('p', { class: 'gate-brand' }, 'THE FROM BRAIN'), h('h1', null, '열지 못했습니다'), h('p', { class: 'gate-msg', role: 'alert' }, e.message), h('div', { class: 'row' }, h('button', { class: 'btn go', type: 'button', onclick: () => location.reload() }, '다시 시도')))));
});
