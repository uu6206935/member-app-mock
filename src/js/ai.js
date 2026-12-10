/* ai.js — AI chat(会員証アプリ用)
   会話は1本だけ。半画面/全画面どちらで開いても同じDOMノードを使うので、画面を移動しても履歴が残る。
   応答は2段構え：
   1) /api/chat(サーバ側に生成AIの中継を置いたときだけ使う。APIキーはブラウザに出さない)
   2) オフライン応答(サーバが無い・通信できないときのルールベース。GitHub Pages ではこちらで動く) */
import { DATA } from './member.js';
import * as P from './persona.js';

const ENDPOINT = '/api/chat';
const STORE_KEY = 'sj.ai.log.v1';
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* 現在の画面(AIに「いま見ている画面」を伝える) */
const ROUTES = [
  ['#/member/home', 'ホーム(会員コード・クーポン・抽選・売れ筋ランキング・新商品・おすすめ情報)'],
  ['#/member/menu', 'メニュー(左上のハンバーガーから開く一覧)'],
  ['#/member/coupon/campaign', 'クーポン･抽選 ＞ キャンペーン'],
  ['#/member/coupon', 'クーポン･抽選 ＞ クーポン'],
  ['#/member/products', '商品(在庫検索)'],
  ['#/member/mypage', 'マイページ'],
  ['#/member/register', '会員登録(バーコード読み取りとお客様情報の入力)'],
  ['#/member/survey', 'お買い物タイプ診断(任意の6問アンケート)'],
];
/* 診断の回答やタイプは送らない:診断の画面は送らず、ほかの画面でも data-ai-private の部分を一瞬隠してから文字を取る
   (同じ処理の中で戻すので、画面には何も起きない) */
function visibleText(app) {
  if ((location.hash || '').startsWith('#/member/survey')) return '(お買い物タイプ診断の画面。回答内容は伏せています)';
  const priv = [...app.querySelectorAll('[data-ai-private]')], keep = priv.map(n => n.style.display);
  priv.forEach(n => { n.style.display = 'none'; });
  const t = app.innerText;
  priv.forEach((n, i) => { n.style.display = keep[i]; });
  return t;
}
function screenInfo() {
  const h = location.hash || '#/member/home', r = ROUTES.find(x => h.startsWith(x[0]));
  const app = document.getElementById('app');
  const menuOpen = !!document.querySelector('.sj.dopen');
  return { 画面名: menuOpen ? 'メニュー(左上のハンバーガーから開く一覧)' : r ? r[1] : 'ホーム', ルート: h, 画面に表示されている文字: (app ? visibleText(app) : '').replace(/\s+/g, ' ').slice(0, 900) };
}

const GREETING = {
  role: 'assistant', greet: true,
  content: 'こんにちは。AI chatです。\nいま開いている画面や、クーポン・抽選・キャンペーン・商品・会員コードなど、このアプリの使い方についてお答えします。',
};
const SUGGESTIONS = ['いま見ている画面を説明して', '使えるクーポンは？', 'お買い物タイプ診断って？', 'わたしのタイプは？', '会員コードの使い方', '会員登録のやり方', 'おすすめの新商品は？'];

let messages = load(), busy = false, sending = false, root = null, gen = 0; /* gen:会話を消すたびに増やす(送信中に消されたら応答を捨てる) */
/* 一度つながらなかったら、このページを開いている間はサーバに問い合わせない(静的ホスティングでは毎回失敗するため)。
   GitHub Pages では中継サーバが無いので、最初から問い合わせない(画面の内容をどこにも送らない) */
let apiDown = /\.github\.io$/.test(location.hostname);
function load() { try { const v = JSON.parse(sessionStorage.getItem(STORE_KEY)); if (Array.isArray(v) && v.length) return v; } catch { /* noop */ } return [GREETING]; }
function save() { try { sessionStorage.setItem(STORE_KEY, JSON.stringify(messages.slice(-40))); } catch { /* noop */ } }

export function chatNode() {
  if (root) return root;
  root = document.createElement('div'); root.className = 'aichat';
  root.innerHTML = `<div class="aichat__log" id="aiLog" role="log" aria-live="polite"></div>
    <div class="aichat__sugg" id="aiSugg">${SUGGESTIONS.map(s => `<button class="chipbtn" type="button" data-sugg="${esc(s)}">${esc(s)}</button>`).join('')}</div>
    <form class="aichat__form" id="aiForm"><textarea class="aichat__input" id="aiInput" rows="1" placeholder="アプリのことを質問する" enterkeyhint="send"></textarea>
    <button class="aichat__send" type="submit" aria-label="送信"><svg viewBox="0 0 24 24" width="20" height="20"><path d="M3.4 20.6 21 12 3.4 3.4l-.02 6.7L16 12 3.38 13.9l.02 6.7Z" fill="currentColor"/></svg></button></form>
    <p class="aichat__legal">応答は生成AIによるものです。内容は画面の表示もあわせてご確認ください。</p>`;
  bind(root); render(); return root;
}
export function clearChat() { if (sending) return; gen++; messages = [GREETING]; save(); render(); }
/* 診断の回答を削除したら、タイプが書かれた会話も消す(送信中なら、その応答も捨てる) */
window.addEventListener('persona-reset', () => { gen++; messages = [GREETING]; save(); render(); });
export function scrollToEnd() { const l = root && $('#aiLog', root); if (l) l.scrollTop = l.scrollHeight; }

function render() {
  if (!root) return;
  const log = $('#aiLog', root); if (!log) return;
  log.innerHTML = messages.map(m => `<div class="msg ${m.role === 'user' ? 'msg--me' : 'msg--ai'}"><div class="msg__body">${mdlite(m.content)}</div></div>`).join('')
    + (busy ? '<div class="msg msg--ai"><div class="msg__body msg__typing"><i></i><i></i><i></i></div></div>' : '');
  $('#aiSugg', root).hidden = messages.length > 1;
}
function mdlite(s) {
  return esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/^[-・]\s+(.*)$/gm, '<span class="msg__li">$1</span>')
    .replace(/\n(?=<span class="msg__li")/g, '').replace(/(<\/span>)\n/g, '$1').replace(/\n/g, '<br>');
}

function bind(node) {
  const form = $('#aiForm', node), input = $('#aiInput', node);
  const grow = () => { input.style.height = 'auto'; input.style.height = `${Math.min(input.scrollHeight, 96)}px`; };
  input.addEventListener('input', grow);
  input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); } });
  form.addEventListener('submit', e => { e.preventDefault(); const t = input.value.trim(); if (!t || sending) return; input.value = ''; grow(); send(t); });
  node.addEventListener('click', e => { const s = e.target.closest('[data-sugg]'); if (s) send(s.dataset.sugg); });
}

async function send(text) {
  if (sending) return;
  sending = true; messages.push({ role: 'user', content: text }); busy = true; render(); scrollToEnd();
  const t0 = Date.now(), myGen = gen;
  let reply, offline = false;
  try { if (apiDown) throw new Error('offline'); reply = await callApi(); } catch { apiDown = true; reply = offlineAnswer(text); offline = true; }
  if (offline) await sleep(Math.max(0, 650 - (Date.now() - t0))); /* 簡易応答でも「考えている」間を少し見せる */
  if (myGen === gen) messages.push({ role: 'assistant', content: reply, offline });
  busy = false; sending = false; save(); render(); scrollToEnd();
}
/* サーバへ送る会話。端末の中で作った簡易応答(診断のタイプやクーポンを含むことがある)は送らない */
const history = () => messages.filter(m => !m.greet && !m.offline).slice(-12).map(m => ({ role: m.role, content: m.content }));

async function callApi() {
  const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), 30000);
  try {
    const res = await fetch(ENDPOINT, { method: 'POST', headers: { 'content-type': 'application/json' }, signal: ctrl.signal, body: JSON.stringify({ messages: history(), context: { note: '表示用のサンプル値', 現在の画面: screenInfo(), アプリの情報: DATA } }) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const d = await res.json(); if (!d.reply) throw new Error('empty'); return d.reply;
  } finally { clearTimeout(timer); }
}

/* オフライン応答(サーバが無い・通信できないときのルールベース)。
   広すぎる言葉(「どこ」「登録」など)で別の話題に吸われないよう、具体的な話題から先に判定する */
const DEMO_NOTE = '※このデモでは、その先の画面は省略しています(押すとホームに戻ります)。';
function offlineAnswer(q) {
  const has = (...w) => w.some(x => q.includes(x));
  const D = DATA, cp = D.クーポン[0], lot = D.抽選ゲーム[0];
  if (has('この画面', 'いま見', '今見', '画面を説明', '今の画面', 'ここはどこ', '何の画面')) {
    const s = screenInfo();
    return `いま開いているのは**${s.画面名}**です。\n表示内容の一部：${s.画面に表示されている文字.slice(0, 150)}…\n画面の使い方や、気になるところを続けて聞いてください。`;
  }
  /* お買い物タイプ診断:診断を指す言葉があるときだけ(「タイプ」「個人情報」だけでは、ほかの話題をとらない) */
  const me = has('わたし', '私', '自分', 'ぼく', '僕', 'おれ', '俺');
  if (has('アンケート', '診断', 'お買い物タイプ', 'なぜこのクーポン', 'どうしてこのクーポン', 'あなた向けクーポン', 'あなた向けのクーポン', 'タイプ別クーポン', '回答を削除', '回答の削除', '回答を消', ...P.TYPE_KEYS.map(k => P.TYPES[k].name))
    || (me && has('タイプ'))) return surveyAnswer(has, me || has('なぜこのクーポン', 'どうしてこのクーポン'));
  if (has('PayPay', '電子マネー', '支払', '決済', 'Apple Pay', 'ペイペイ')) return `PayPay・電子マネー・Apple Pay などの支払い方法は、ホーム右下の「**決済を登録**」や、左上のメニュー(≡)の「各種サービス」から設定します。\n${DEMO_NOTE}`;
  if (has('会員登録', '新規', 'カード読', '読み取', '登録のやり方', '登録の仕方', '会員になる')) return '会員登録は、左上のメニュー(≡)から「**会員登録**」を開きます。\n- カメラが起動するので、お手持ちの会員カードのバーコードを枠内に合わせます\n- 読み取ったカード番号をもとに、お客様情報の入力欄が自動で入力されます\n- 内容を確認して「**登録する**」を押すと完了です';
  if (has('抽選', 'ダイヤ', 'ゲーム')) return `いま参加できる抽選は**${lot.内容}**です(${lot.期限})。\nホームの「抽選ゲーム・特典選択など」か、クーポン･抽選 ＞ キャンペーンの「抽選に参加する」から参加します。\n${DEMO_NOTE}`;
  if (has('キャンペーン')) return `開催中のキャンペーンは**${D.開催中のキャンペーン件数}件**あります。期限の近いものから：\n${D.開催中のキャンペーン_主なもの.map(c => `- ${c.内容}(${c.期限})`).join('\n')}\nクーポン･抽選 ＞ キャンペーンで一覧を見られます。`;
  if (has('クーポン', '割引', '値引', 'お得')) {
    const st = P.load(), mine = P.myCoupons(st);
    const extra = mine.length ? `\n${mine.map(c => `- ${c.item} ${c.unit} ${c.off}円引き(有効期限：${c.limit}、${P.TYPES[c.type].name}向け)`).join('\n')}`
      : P.answered(st) ? '\n(タイプ別クーポンはオフになっています。マイページの「お買い物タイプ」でオンにできます)'
        : '\n※任意の「お買い物タイプ診断」(6問)に答えると、あなた向けの30円引きクーポンが2枚増えます。';
    return `いま使えるクーポンは**${1 + mine.length}件**です。\n- ${cp.内容}(有効期限：**${cp.有効期限}**)${extra}\n${cp.使い方}します。\n${DEMO_NOTE}`;
  }
  if (has('会員コード', 'バーコード', 'レジ', '提示', 'スキャン')) return `会員コードは、画面下中央の「**会員コード**」ボタンか、ホームのカードのバーコードをタップすると大きく表示されます。\nお会計の前に店員さんに見せて、スキャンしてもらってください。\n- 会員コード：${D.会員コード}(サンプル)\n- 精算が終わってからのスキャンは無効です`;
  if (has('新商品', 'おすすめ', '新しい')) return `今週のおすすめ新商品です。\n${D.おすすめ新商品.map(p => `- ${p.商品}：${p.価格}`).join('\n')}\nホームの「おすすめ新商品」や、画面下の「在庫検索」で一覧を見られます。`;
  if (has('ランキング', '売れ筋', '人気')) return `売れ筋ランキング(惣菜・サラダ)です。\n${D.売れ筋ランキング_惣菜サラダ.map(p => `- ${p.順位}位 ${p.商品}：${p.価格}`).join('\n')}`;
  if (has('在庫', '店舗', 'お店', '近く', 'どこ')) return `画面下の「**在庫検索**」で商品を選び、「在庫のある店舗を探す」を押すと、近くの店舗の在庫を調べられます。いまの地域は${D.商品在庫検索の地域}です。\n${DEMO_NOTE}`;
  if (has('ランク', 'マイル', 'ポイント', 'メダル')) return `ホームのカード左側のメダルが現在のランクです。今月は「**買うほどランクアップチャレンジ**」を開催中で、マイページにも案内があります。\nV ポイントの利用設定は、左上のメニュー(≡)の「各種サービス」から行います。\n${DEMO_NOTE}`;
  if (has('メニュー', '使い方', 'できること', 'ヘルプ', '何ができ')) return 'このアプリでできることです。\n- **会員コード**：レジで提示してポイント・特典を受け取る\n- **クーポン･抽選**：クーポンの利用、抽選ゲーム、キャンペーン\n- **在庫検索**：新商品のチェックと在庫のある店舗探し\n- **マイページ**：利用履歴、ランクアップチャレンジ、LINE とID連携\n- **会員登録**：左上のメニューから、会員カードを読み取って登録';
  return 'ご質問ありがとうございます。いまは簡易応答でお答えしています。\n次のような質問にはすぐお答えできます：\n- 「使えるクーポンは？」\n- 「会員コードの使い方」\n- 「会員登録のやり方」\n- 「おすすめの新商品は？」\n- 「いま見ている画面を説明して」';
}
/* お買い物タイプ診断についての答え(この端末の中だけで作る) */
function surveyAnswer(has, me) {
  if (has('削除', '消', '個人情報', '送信', '送ら', '保存')) {
    return 'お買い物タイプ診断の回答は、このデモでは**この端末のこのブラウザの中にだけ**保存し、どこにも送信しません。\n- マイページの「お買い物タイプ」の「回答を削除する」で、いつでも削除できます\n- 削除すると、タイプ別クーポンはすぐになくなります(今までのクーポンはそのまま使えます)\n- 実際のサービスでは、会員IDと結び付けてレシートとアプリのクーポンに使う想定です(使いみちは診断の最初の画面に書いています)';
  }
  const st = P.load();
  if (!st.type || !me) {
    const start = P.inviteVisible(st) ? 'ホームの「あなたへのおすすめクーポン」か、マイページの「お買い物タイプ診断」から始められます。' : 'マイページの「お買い物タイプ診断」から始められます。';
    return `お買い物タイプ診断は、**任意の6問・約1分**のアンケートです。\n- お買い物のスタイルについての答えから、4つのタイプのどれに近いかを判定します\n- 答えると、タイプに合う**30円引きクーポンが2枚**増えます(どのタイプでも同じ枚数・同じ額)\n- ${st.thanks ? '回答のお礼のポイントは、お渡し済みです' : `はじめて答えたときは、お礼に**${P.THANKS_POINTS}ポイント**`}\n- 答えなくても、今のクーポンや特典は減りません\n${st.type ? 'あなたは回答済みです。タイプは「わたしのタイプは？」と聞くか、マイページで確認できます。' : start}`;
  }
  const t = P.TYPES[st.type], cps = P.couponsOf(st.type);
  const how = { answer: '6問の答えの傾向から判定', pick: 'ご自分で選んだタイプ', demo: 'デモ用に指定したタイプ' }[st.how] || '';
  return `あなたのお買い物タイプは**${t.name}**です(${[st.at, how].filter(Boolean).join('、')})。\n${t.desc}\n${st.off ? 'いまはタイプ別クーポンを**オフ**にしています(オンにすると次の2枚が使えます)：' : 'いまのあなた向けクーポン：'}\n${cps.map(c => `- ${c.item} ${c.unit} ${c.off}円引き(有効期限：${c.limit})`).join('\n')}\nタイプに合いそうな商品のクーポンをお届けしています。マイページの「お買い物タイプ」から、やり直し・自分で選ぶ・タイプ別クーポンのオフ・回答の削除ができます。`;
}
window.__ai = { messages: () => messages };
