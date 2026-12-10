/* main.js — ルーター(#/member/...)と AI chat のドック
   作り込んでいない画面・未知のURLは、すべて会員証アプリのホームに戻す */
import * as member from './member.js';
import * as register from './register.js';
import { chatNode, clearChat, scrollToEnd } from './ai.js';

const HOME = '#/member/home';

function route() {
  const [app, ...sub] = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  const r = app !== 'member' ? null : sub[0] === 'register' ? (sub.length === 1 ? register.render(sub) : null) : member.render(sub);
  if (!r) { location.replace(HOME); return; }
  const el = document.getElementById('app');
  el.innerHTML = r.html; window.scrollTo(0, 0);
  r.mount && r.mount(el);
}
window.addEventListener('hashchange', route);
route();

/* ---- AI chat(半画面/全画面ドック。会話は1本を使い回し、画面を移動しても開閉状態と履歴を保つ) ---- */
const dock = document.createElement('div');
dock.id = 'aidock'; dock.hidden = true; dock.className = 'aidock aidock--half';
dock.innerHTML = `<div class="aidock__head"><span class="aidock__title"><i class="spark"></i>AI chat</span>
  <button type="button" id="aiMode" aria-label="全画面にする">全画面</button><button type="button" id="aiClear">履歴を消去</button><button type="button" id="aiClose" aria-label="閉じる">×</button></div><div class="aidock__body" id="aiBody"></div>`;
document.body.appendChild(dock);
dock.querySelector('#aiBody').appendChild(chatNode());
const fab = document.createElement('button');
fab.id = 'aifab'; fab.type = 'button'; fab.innerHTML = '<i class="spark"></i>AI chat';
document.body.appendChild(fab);
const setDock = (open, mode) => {
  if (mode) { dock.classList.toggle('aidock--full', mode === 'full'); dock.classList.toggle('aidock--half', mode === 'half'); dock.querySelector('#aiMode').textContent = mode === 'full' ? '半画面' : '全画面'; }
  dock.hidden = !open; fab.hidden = open; document.body.classList.toggle('ai-open', open && !dock.classList.contains('aidock--full'));
  if (open) setTimeout(scrollToEnd, 30);
};
fab.onclick = () => setDock(true);
dock.querySelector('#aiClose').onclick = () => setDock(false);
dock.querySelector('#aiClear').onclick = clearChat;
dock.querySelector('#aiMode').onclick = () => setDock(true, dock.classList.contains('aidock--full') ? 'half' : 'full');
