/* survey.js — お買い物タイプ診断(任意の6問アンケート)の画面
   #/member/survey         … 未回答なら説明から、回答済みなら結果を表示
   #/member/survey/redo    … 説明からもう一度答える
   #/member/survey/pick    … タイプを自分で選ぶ
   #/member/survey/type/A  … デモ用:タイプを指定して結果へ(発表で4タイプを順に見せるとき)
   #/member/survey/reset   … デモ用:回答を削除してホームへ(マイページの「回答を削除する」と同じ)
   #/member/survey/reset/all … デモ用:記録をすべて消して、はじめての状態に戻す
   説明 → 6問(1問1画面) → 判定中 → 結果 は同じ URL の中で切り替える(途中でやめた回答は保存しない) */
import * as P from './persona.js';

const S = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ic = {
  close: S('<path d="M6 6l12 12M18 6L6 18"/>'),
  back: S('<path d="M15 5l-7 7 7 7"/>'),
  check: S('<path d="M5 12.5l4.2 4.2L19 7"/>'),
  spark: S('<path d="M12 2.5l2.3 6.2 6.2 2.3-6.2 2.3L12 19.5l-2.3-6.2L3.5 11l6.2-2.3z"/>'),
};
const sleep = ms => new Promise(r => setTimeout(r, ms));
class Stop extends Error {}
const HOW = { answer: '回答から判定', pick: 'ご自分で選択', demo: 'デモ用に指定' };

/* prev:閉じたときに戻る画面 / last:この画面の直前に表示していた URL */
export function render(sub, prev, last) {
  const [, a, b] = sub;
  if (sub.length === 1) return screen('auto', prev, last);
  if (sub.length === 2 && a === 'redo') return screen('intro', prev, last);
  if (sub.length === 2 && a === 'pick') return screen('pick', prev, last);
  if (sub.length === 2 && a === 'reset') return { html: '', mount() { P.reset(); location.replace('#/member/home'); } };
  if (sub.length === 3 && a === 'reset' && b === 'all') return { html: '', mount() { P.wipe(); location.replace('#/member/home'); } };
  if (sub.length === 3 && a === 'type' && P.TYPE_KEYS.includes(b)) return { html: '', mount() { P.demo(b); location.replace('#/member/survey'); } };
  return null;
}

function screen(start, prev, last) {
  return { html: '<div class="scr sv" id="sv"></div>', mount: el => mount(el.querySelector('#sv'), start, prev || '#/member/home', last) };
}

function mount(root, start, prev, last) {
  const wait = async ms => { await sleep(ms); if (!root.isConnected) throw new Stop(); };
  /* アプリ内のリンクで来たときは「戻る」と同じ動き(履歴が増えない)。直接開いたときや会員登録から来たときは前の画面へ置き換え */
  const leave = () => { if (last && last === prev && history.length > 1) history.back(); else location.replace(prev); };
  const settle = () => { if (location.hash !== '#/member/survey') history.replaceState(null, '', '#/member/survey'); };
  const answers = Array(P.QUESTIONS.length).fill(null);
  let thanksNow = false;

  const hdr = (title, back) => `<header class="sv-hdr">${back ? `<button type="button" class="ib" data-back aria-label="戻る">${ic.back}</button>` : '<span class="ib"></span>'}<h1>${title}</h1><button type="button" class="ib" data-leave aria-label="閉じる">${ic.close}</button></header>`;
  const show = html => { root.innerHTML = html; window.scrollTo(0, 0); };

  /* ---------- 説明(任意であること・使いみち・保存場所) ---------- */
  function intro() {
    const s = P.load();
    show(`${hdr('お買い物タイプ診断')}
    <div class="sv-body">
      <div class="sv-hero"><span class="sv-mark">${ic.spark}</span><span class="sv-opt">回答は任意です</span>
        <h2>6問・約1分</h2><p>お買い物のスタイルについての質問に答えると、あなたのタイプに合うクーポンが届きます。</p></div>
      <ul class="sv-get">
        <li><b>30円引きクーポン 2枚</b><span>どのタイプでも同じ枚数・同じ値引き額です</span></li>
        <li>${s.thanks ? '<b>回答のお礼はお渡し済みです</b><span>もう一度答えても、お礼のポイントは増えません</span>' : `<b>回答のお礼 ${P.THANKS_POINTS}ポイント</b><span>はじめて答えたときに1回だけ</span>`}</li>
      </ul>
      <section class="sv-purpose">
        <h3>回答の使いみち</h3>
        <p>ご回答を分析して「お買い物タイプ」を判定し、タイプに合わせたクーポンとおすすめの表示に使います。</p>
        <ul>
          <li>答えなくても、今のクーポンや特典は減りません</li>
          <li>マイページの「お買い物タイプ」から、いつでもやり直し・タイプ別クーポンのオフ・回答の削除ができます</li>
          <li>このデモでは、回答はこの端末のこのブラウザの中にだけ保存し、どこにも送信しません</li>
          <li>実際のサービスでは、会員IDと結び付けて、レシートとアプリのクーポンに使う想定です</li>
        </ul>
      </section>
    </div>
    <div class="sv-foot"><button type="button" class="sv-btn main" data-start>目的に同意してはじめる</button><button type="button" class="sv-btn sub" data-leave>あとで</button></div>`);
    root.className = 'scr sv sv-intro';
  }

  /* ---------- 質問(1問1画面。選ぶと少し強調してから次へ) ---------- */
  function question(i) {
    const q = P.QUESTIONS[i], n = P.QUESTIONS.length;
    show(`${hdr('お買い物タイプ診断', true)}
    <div class="sv-body">
      <div class="sv-prog"><span>${i + 1}<small> / ${n}</small></span><ol>${P.QUESTIONS.map((_, k) => `<li class="${k < i ? 'ok' : k === i ? 'on' : ''}"></li>`).join('')}</ol></div>
      <h2 class="sv-q" id="sv-q">${q.text}</h2>
      <p class="sv-hint">いちばん近いものを選んでください</p>
      <div class="sv-scale" role="radiogroup" aria-labelledby="sv-q">
        ${P.SCALE.map(([v, label]) => `<button type="button" role="radio" aria-checked="${answers[i] === v}" class="${answers[i] === v ? 'sel' : ''}" data-v="${v}"><span class="dw"><i class="dot d${Math.abs(v)} ${v > 0 ? 'p' : v < 0 ? 'm' : 'z'}"></i></span><span>${label}</span></button>`).join('')}
      </div>
    </div>
    <div class="sv-foot row"><button type="button" class="sv-btn sub" data-back>${i === 0 ? '説明に戻る' : '前の質問'}</button><button type="button" class="sv-btn sub" data-leave>やめる</button></div>`);
    root.className = 'scr sv sv-ask';
    root.dataset.i = i;
  }

  /* ---------- 判定中 ---------- */
  async function judging() {
    show(`<div class="sv-judge"><span class="spin"></span><b>タイプを判定しています</b><p>回答はこの端末の中だけで判定しています</p></div>`);
    root.className = 'scr sv sv-wait';
    await wait(900);
    const r = P.answer(answers);
    thanksNow = r.firstThanks;
    settle();
    result();
  }

  /* ---------- 結果 ---------- */
  function result() {
    const s = P.load();
    if (!s.type) { intro(); return; }
    const t = P.TYPES[s.type];
    const why = s.how === 'pick' ? 'ご自分で選んだタイプです' : s.how === 'demo' ? 'デモ用にタイプを指定しています' : P.reason(s.answers, s.type);
    const cps = P.couponsOf(s.type);
    show(`${hdr('診断結果')}
    <div class="sv-body">
      <div class="sv-res" style="--tc:${t.color}">
        <p class="pre">${s.how === 'answer' ? 'あなたの答えは' : 'あなたのタイプは'}</p>
        <h2>${t.name}</h2>
        <p class="post">${s.how === 'answer' ? 'に近い傾向です' : 'です'}</p>
        <p class="desc">${t.desc}</p>
        ${why ? `<p class="why"><b>${s.how === 'answer' ? '判定の理由' : 'メモ'}</b>${why}</p>` : ''}
      </div>
      ${thanksNow ? `<div class="sv-thanks"><span>${ic.check}</span><p><b>回答のお礼 ${P.THANKS_POINTS}ポイント</b>を付与しました(デモ表示)</p></div>` : ''}
      <div class="sv-cps">
        <h3>${t.name}のあなたへ <small>30円引きクーポン ${cps.length}枚</small></h3>
        ${s.off ? '<p class="sv-offnote">タイプ別クーポンはオフになっています。マイページの「お買い物タイプ」でオンにできます。</p>' : ''}
        <div class="list ${s.off ? 'dim' : ''}">${cps.map(c => P.couponHtml(c, 'sm')).join('')}</div>
        <p class="sv-note">有効期限 ${cps[0].limit}。今までのクーポンもそのまま使えます。</p>
      </div>
      <p class="sv-small">${s.how === 'answer' ? 'タイプは6問の答えの傾向から判定しています。ちがうと感じたら、自分で選び直せます。' : 'ほかのタイプに変えたいときは「自分で選ぶ」から選び直せます。'}</p>
    </div>
    <div class="sv-foot"><button type="button" class="sv-btn main" data-go="#/member/coupon">クーポンを見る</button>
      <div class="row"><button type="button" class="sv-btn sub" data-pick>ちがうかも？自分で選ぶ</button><button type="button" class="sv-btn sub" data-redo>もう一度答える</button></div></div>`);
    root.className = 'scr sv sv-result';
  }

  /* ---------- 自分で選ぶ ---------- */
  function pickScreen() {
    const s = P.load();
    show(`${hdr('タイプを自分で選ぶ', !!s.type)}
    <div class="sv-body">
      <p class="sv-lead">いちばん近いと思うタイプを選んでください。どのタイプでも、30円引きクーポン2枚です。</p>
      <div class="sv-picks">${P.TYPE_KEYS.map(k => {
        const t = P.TYPES[k];
        return `<button type="button" class="sv-pk ${s.type === k ? 'cur' : ''}" data-type="${k}" style="--tc:${t.color}"><b>${t.name}${s.type === k ? '<em>いまのタイプ</em>' : ''}</b><span>${t.desc}</span><small>クーポン：${P.couponsOf(k).map(c => c.item).join('・')}</small></button>`;
      }).join('')}</div>
    </div>`);
    root.className = 'scr sv sv-pick';
  }

  /* ---------- 操作 ---------- */
  let phase = start === 'auto' ? (P.answered() ? 'result' : 'intro') : start;
  const go = (p, i) => { phase = p; if (p === 'intro') intro(); else if (p === 'q') question(i); else if (p === 'result') result(); else if (p === 'pick') pickScreen(); };
  root.addEventListener('click', async e => {
    const t = e.target.closest('button, a'); if (!t || !root.contains(t)) return;
    if (t.hasAttribute('data-leave')) { leave(); return; }
    if (root.classList.contains('busy')) return;           /* 答えを選んで次へ進むまでの間は、ほかの操作を受け付けない */
    if (t.hasAttribute('data-start')) { go('q', 0); return; }
    if (t.dataset.go) { location.hash = t.dataset.go; return; }
    if (t.hasAttribute('data-pick')) { go('pick'); return; }
    if (t.hasAttribute('data-redo')) { answers.fill(null); thanksNow = false; go('intro'); return; }
    if (t.dataset.type) { P.pick(t.dataset.type); thanksNow = false; settle(); go('result'); return; }
    if (t.hasAttribute('data-back')) {
      if (phase === 'q') { const i = +root.dataset.i; if (i === 0) go('intro'); else go('q', i - 1); }
      else if (phase === 'pick') go(P.answered() ? 'result' : 'intro');
      return;
    }
    if (t.dataset.v !== undefined && phase === 'q') {
      const i = +root.dataset.i, v = +t.dataset.v;
      answers[i] = v;
      root.querySelectorAll('.sv-scale button').forEach(b => { const on = b === t; b.classList.toggle('sel', on); b.setAttribute('aria-checked', on); });
      root.classList.add('busy');
      try {
        await wait(280);
        if (phase !== 'q' || +root.dataset.i !== i) return;
        if (i + 1 < P.QUESTIONS.length) go('q', i + 1);
        else { phase = 'wait'; await judging(); phase = 'result'; }
      } catch (err) { if (!(err instanceof Stop)) throw err; }
    }
  });
  go(phase, 0);
}
