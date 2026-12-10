/* persona.js — お買い物タイプ診断(任意の6問アンケート)とタイプ別クーポン
   ・質問、タイプ、クーポン、判定、保存をここにまとめる。ほかのファイルには依存しない(import しない)
   ・判定は「4タイプの中心にいちばん近いタイプ」。中心・平均・ばらつきはデモ用に小数1桁に丸めた判定表
   ・回答はこの端末のブラウザ(localStorage)にだけ保存し、どこにも送らない */

/* 質問6問(元のアンケートの文のまま)。short は根拠の表示やマイページで使う短い言い方 */
export const QUESTIONS = [
  { text: '消耗品などは気に入ったものを繰り返し使い続ける', short: '気に入ったものを繰り返し使う' },
  { text: '人が持っているのを見て、思わず欲しくなってしまうことが多い', short: '人が持っている物が欲しくなる' },
  { text: '一度使って気に入った商品は同じシリーズやその会社の別商品を購入する', short: '気に入った商品のシリーズを買う' },
  { text: '貯めたポイントは期限を調べ、使えるうちにまめに商品や特典と交換する', short: 'ポイントをまめに使う' },
  { text: '新商品が出ると情報をチェックせずにはいられない', short: '新商品の情報をチェックする' },
  { text: '商品の評判や口コミをチェックしてから買い物をすることが多い', short: '口コミをチェックしてから買う' },
];
/* 答えの目盛り(−4〜+4 の9段階)。上から「当てはまる」 */
export const SCALE = [
  [4, 'とても当てはまる'], [3, 'かなり当てはまる'], [2, 'まあ当てはまる'], [1, '少し当てはまる'], [0, 'どちらともいえない'],
  [-1, '少し当てはまらない'], [-2, 'あまり当てはまらない'], [-3, 'ほとんど当てはまらない'], [-4, 'まったく当てはまらない'],
];

/* デモ用の判定表(小数1桁に丸めた値) */
const MU = [0.8, -1.1, 0.4, 0.8, -1.1, 0.3];
const SD = [1.5, 1.8, 1.3, 1.7, 1.8, 1.7];
const CENTER = {
  A: [-0.5, -0.9, -1.2, -0.6, -1.0, -0.8],
  B: [-0.5, 0.4, -0.3, -0.4, 0.4, -0.2],
  C: [1.0, -1.0, 0.7, 0.6, -0.9, 0.2],
  D: [0.5, 0.6, 0.6, 0.8, 0.4, 0.8],
};
export const TYPE_KEYS = ['A', 'B', 'C', 'D'];

/* タイプのちがいは文字の色だけで見せる(白地で読める濃さにしている) */
export const TYPES = {
  A: { name: '気軽にサクッと派', desc: '流行やブランドにはあまりこだわらず、そのときの気分で気軽に選ぶタイプです。', color: '#0b7cb0' },
  B: { name: 'バランス派', desc: '新しいものも気にしつつ、定番もほどよく選ぶタイプです。', color: '#6a4cc0' },
  C: { name: 'いつもの安心派', desc: '気に入ったものをくり返し選ぶタイプです。ポイントもしっかり使います。', color: '#b85805' },
  D: { name: '情報キャッチ派', desc: '口コミをチェックし、ポイントも上手に使って買い物するタイプです。', color: '#08844a' },
};

/* タイプ別クーポン(どのタイプも30円引き2枚・同じ条件。商品名は一般名だけ) */
const LIMIT = '2026/12/24';
export const COUPONS = [
  { id: 'a1', type: 'A', item: '果実の棒アイス', unit: 'いずれか1本', icon: 'ice' },
  { id: 'a2', type: 'A', item: '烏龍茶', unit: 'いずれか1本', icon: 'oolong' },
  { id: 'b1', type: 'B', item: '今週の新商品', unit: 'いずれか1品', icon: 'new' },
  { id: 'b2', type: 'B', item: 'ブラックコーヒー', unit: 'いずれか1本', icon: 'coffee' },
  { id: 'c1', type: 'C', item: 'ヨーグルト', unit: 'いずれか1品', icon: 'yogurt' },
  { id: 'c2', type: 'C', item: '乳製品飲料', unit: 'いずれか1本', icon: 'milk' },
  { id: 'd1', type: 'D', item: '豆乳飲料', unit: 'いずれか1本', icon: 'soy' },
  { id: 'd2', type: 'D', item: '野菜ジュース', unit: 'いずれか1本', icon: 'veg' },
].map(c => ({ ...c, off: 30, limit: LIMIT }));
export const THANKS_POINTS = 50;

/* ---------- 判定 ---------- */
const z = a => a.map((v, i) => (v - MU[i]) / SD[i]);
const dist = (zs, c) => zs.reduce((s, v, i) => s + (v - c[i]) ** 2, 0);
/* answers: −4〜4 の数6つ → 'A'〜'D'(同じ距離なら A,B,C,D の順で先のもの) */
export function classify(answers) {
  const zs = z(answers);
  let best = null, bd = Infinity;
  for (const k of TYPE_KEYS) { const d = dist(zs, CENTER[k]); if (d < bd) { bd = d; best = k; } }
  return best;
}
/* 根拠の1行:本人の答えのうち、判定したタイプの中心と同じ向き(当てはまる/当てはまらない)のものから、
   2番目に近いタイプとの差にいちばん効いた質問を2つまで出す。バランス派は「全体の傾向」で説明する */
export function reason(answers, type) {
  if (!Array.isArray(answers) || answers.length !== QUESTIONS.length || !TYPE_KEYS.includes(type)) return '';
  if (type === 'B') return '4つのタイプの中で、答え全体の傾向がいちばん近かったため';
  const zs = z(answers);
  const second = TYPE_KEYS.filter(k => k !== type).sort((a, b) => dist(zs, CENTER[a]) - dist(zs, CENTER[b]))[0];
  const rc = CENTER[type].map((c, i) => c * SD[i] + MU[i]);           /* タイプの中心を答えの目盛り(−4〜4)に戻したもの */
  const gain = i => (zs[i] - CENTER[second][i]) ** 2 - (zs[i] - CENTER[type][i]) ** 2;
  let pick = answers.map((v, i) => i).filter(i => Math.abs(rc[i]) >= 0.5 && answers[i] !== 0 && Math.sign(answers[i]) === Math.sign(rc[i]))
    .sort((a, b) => gain(b) - gain(a)).slice(0, 2);
  if (!pick.length) return '6問の答え全体の傾向から判定しました';
  const pos = pick.filter(i => answers[i] > 0).map(i => `「${QUESTIONS[i].short}」`);
  const neg = pick.filter(i => answers[i] < 0).map(i => `「${QUESTIONS[i].short}」`);
  const parts = [];
  if (pos.length) parts.push(`${pos.join('と')}に当てはまる`);
  if (neg.length) parts.push(`${neg.join('と')}に当てはまらない`);
  return `${parts.join('、')}と答えたため`;
}

/* ---------- 保存(この端末のブラウザの中だけ) ---------- */
const KEY = 'member-app-mock.survey.v1';
const DAY = 24 * 60 * 60 * 1000;
/* 状態:{ v:1, type, answers, how:'answer'|'pick'|'demo', at:'YYYY/MM/DD', off, thanks, dismissedAt }
   保存できない環境(Cookie をブロックしているなど)では、ページを開いている間だけメモリに持つ */
let mem = null;
function check(s) {
  if (!s || typeof s !== 'object' || s.v !== 1) return { v: 1 };
  if (s.type && !TYPE_KEYS.includes(s.type)) s.type = null;
  if (!(Array.isArray(s.answers) && s.answers.length === QUESTIONS.length && s.answers.every(v => Number.isInteger(v) && Math.abs(v) <= 4))) s.answers = null;
  if (typeof s.at !== 'string' || !/^\d{4}\/\d{2}\/\d{2}$/.test(s.at)) s.at = '';
  if (!['answer', 'pick', 'demo'].includes(s.how)) s.how = s.answers ? 'answer' : 'pick';
  if (s.how === 'answer' && !s.answers) s.how = 'pick';
  if (typeof s.dismissedAt !== 'number') s.dismissedAt = null;
  return s;
}
export function load() {
  if (mem) return check({ ...mem });
  try { return check(JSON.parse(localStorage.getItem(KEY))); } catch { return { v: 1 }; }
}
function save(s) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); mem = null; } catch { mem = { ...s }; }
  return s;
}
const today = () => { const d = new Date(); return `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`; };

/* 回答して判定。お礼のポイントは1回だけ(やり直しや削除のあとでは増えない) */
export function answer(answers) {
  const s = load();
  const first = !s.thanks;
  const type = classify(answers);
  save({ v: 1, type, answers: answers.slice(), how: 'answer', at: today(), off: false, thanks: true, dismissedAt: s.dismissedAt || null });
  return { type, firstThanks: first };
}
/* 自分でタイプを選ぶ(値引き額はどのタイプも同じなので損得は出ない) */
export function pick(type) {
  const s = load();
  return save({ ...s, v: 1, type, how: 'pick', at: today(), off: false });
}
/* デモ用:タイプを指定する(発表で4タイプを順に見せるとき) */
export function demo(type) {
  const s = load();
  return save({ v: 1, type, answers: null, how: 'demo', at: today(), off: false, thanks: s.thanks || false, dismissedAt: s.dismissedAt || null });
}
export function setOff(off) { const s = load(); if (!s.type) return s; return save({ ...s, off: !!off }); }
/* 回答とタイプを削除。お礼を渡したことだけは残す(もう一度答えてもお礼は増えない)。
   削除した直後にまた勧めないよう、案内カードは30日出さない(マイページの入口は残る) */
export function reset() {
  const s = load();
  const r = save({ v: 1, thanks: !!s.thanks, dismissedAt: Date.now() });
  window.dispatchEvent(new CustomEvent('persona-reset'));
  return r;
}
/* デモ用:記録をすべて消して、はじめての状態に戻す(お礼の表示も、もう一度見せられる) */
export function wipe() {
  mem = null;
  try { localStorage.removeItem(KEY); } catch { mem = { v: 1 }; }
  window.dispatchEvent(new CustomEvent('persona-reset'));
}
/* 案内カードの×:30日は出さない */
export function dismiss() { const s = load(); return save({ ...s, dismissedAt: Date.now() }); }

/* 画面で使う問い合わせ */
export const answered = (s = load()) => !!s.type;
export const active = (s = load()) => !!s.type && !s.off;            /* タイプ別クーポンを出す */
export const inviteVisible = (s = load()) => !s.type && !(s.dismissedAt && Date.now() - s.dismissedAt < 30 * DAY);
export const myCoupons = (s = load()) => (active(s) ? COUPONS.filter(c => c.type === s.type) : []);
export const couponsOf = type => COUPONS.filter(c => c.type === type);

/* ---------- クーポンの見た目(今のクーポン画像と同じ形を HTML/CSS で作る) ---------- */
const ICONS = {
  ice: '<rect x="20" y="8" width="20" height="30" rx="9" fill="#ff8a65"/><rect x="20" y="8" width="20" height="13" rx="9" fill="#ffd54f"/><path d="M20 21h20v8H20z" fill="#ffb74d"/><rect x="27.5" y="37" width="5" height="16" rx="2.5" fill="#d7b07a"/>',
  oolong: '<rect x="25" y="5" width="10" height="6" rx="1.5" fill="#c0392b"/><path d="M23 11h14l2 7v30a4 4 0 0 1-4 4H25a4 4 0 0 1-4-4V18z" fill="#c98a3c"/><rect x="21" y="24" width="18" height="13" fill="#fff3e0"/><path d="M26 30.5h8" stroke="#8d5524" stroke-width="2.4" stroke-linecap="round"/>',
  new: '<path d="M30 5l6.6 13.4 14.8 2.2-10.7 10.4 2.5 14.7L30 38.8l-13.2 6.9 2.5-14.7L8.6 20.6l14.8-2.2z" fill="#ffca28"/><text x="30" y="31" text-anchor="middle" font-size="9" font-weight="700" fill="#e65100" font-family="sans-serif">NEW</text>',
  coffee: '<path d="M16 18h28l-3.5 32a3 3 0 0 1-3 2.6H22.5a3 3 0 0 1-3-2.6z" fill="#5d4037"/><rect x="14" y="12" width="32" height="7" rx="2" fill="#3e2723"/><rect x="18.5" y="28" width="23" height="10" fill="#efebe9"/><path d="M24 33h12" stroke="#5d4037" stroke-width="2.4" stroke-linecap="round"/>',
  yogurt: '<path d="M14 20h32l-4 30a4 4 0 0 1-4 3.4H22a4 4 0 0 1-4-3.4z" fill="#ffffff" stroke="#90caf9" stroke-width="2"/><rect x="12" y="15" width="36" height="6" rx="2" fill="#42a5f5"/><circle cx="30" cy="36" r="7" fill="#f48fb1"/>',
  milk: '<rect x="24" y="6" width="12" height="7" rx="2" fill="#ef5350"/><path d="M22 13h16v8l3 5v23a4 4 0 0 1-4 4H23a4 4 0 0 1-4-4V26l3-5z" fill="#ffffff" stroke="#bdbdbd" stroke-width="2"/><rect x="19" y="31" width="22" height="10" fill="#ffcdd2"/>',
  soy: '<path d="M18 16l12-9 12 9v34a3 3 0 0 1-3 3H21a3 3 0 0 1-3-3z" fill="#fff8e1" stroke="#d4b483" stroke-width="2"/><ellipse cx="26" cy="35" rx="4" ry="5" fill="#c8a24a"/><ellipse cx="34.5" cy="35" rx="4" ry="5" fill="#d8b45a"/><path d="M18 22h24" stroke="#8bc34a" stroke-width="3"/>',
  veg: '<path d="M18 16l12-9 12 9v34a3 3 0 0 1-3 3H21a3 3 0 0 1-3-3z" fill="#fb8c00"/><path d="M30 26c-6 0-8 6-8 10 0 6 4 10 8 10s8-4 8-10c0-4-2-10-8-10z" fill="#e53935"/><path d="M30 26c0-4 3-7 6-7-1 3-3 6-6 7zM30 26c0-4-3-7-6-7 1 3 3 6 6 7z" fill="#43a047"/>',
};
export const icon = (k, cls = '') => `<svg class="${cls}" viewBox="0 0 60 60" aria-hidden="true">${ICONS[k] || ''}</svg>`;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/* size: 'sm'(ホーム 257x114) / 'lg'(クーポン画面 241x107、虫眼鏡つき) */
export function couponHtml(c, size = 'sm') {
  const t = TYPES[c.type];
  return `<div class="pc pc-${size}" role="img" aria-label="${esc(`${t.name}向け ${c.item} ${c.unit} ${c.off}円引き`)}">
    <div class="pc-l">${icon(c.icon, 'pc-ic')}<small>※商品は一例です。</small></div>
    <div class="pc-sep"><span>SPECIAL COUPON</span></div>
    <div class="pc-r"><b class="pc-h" style="color:${t.color}">${esc(t.name)}のあなたへ</b><b class="pc-n">対象の${esc(c.item)}<br>${esc(c.unit)}</b>
      <div class="pc-p"><b>${c.off}</b><span><small>当店<br>標準価格(税抜)より</small><em>円引き</em></span></div></div>
    <div class="pc-ft">ご利用については詳細をご確認ください。</div>
    ${size === 'lg' ? '<i class="pc-zoom" aria-hidden="true"></i>' : ''}
  </div>`;
}
