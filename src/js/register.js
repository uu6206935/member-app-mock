/* register.js — 会員登録の演出
   左上メニューの「会員登録」から開く。
   ① カメラで会員カードのバーコードを読み取る(カメラは使わず、写真 src/img/reg/scan_camera.jpg で再現)
   ② 読み取ったカード番号をもとに、会員登録フォームを自動入力する
   ③ 「登録する」を押すと登録完了画面 → ホームへ(未回答なら、任意のお買い物タイプ診断も案内する)
   画面を離れたら(要素が外れたら)演出はその場で止める。 */

import { CODE as MEMBER_CODE } from './member.js';
import { answered } from './persona.js';

const IMG = 'src/img/reg/';
const CARD_NO = '1 234567 111111';     /* 写真のバーコードの下に印字されている番号 */
/* 写真(切り出し後 338x452px)上の位置。読み取り枠と、バーコードのシール部分の四隅 */
const CAM = { w: 338, h: 452, win: [49, 106, 289, 346], bar: [[100, 229], [237, 203], [239, 245], [106, 272]] };
const P = { sei: '山田', mei: '花子', seiK: 'ヤマダ', meiK: 'ハナコ', y: '1998', m: '4', d: '2', sex: 'f', tel: '090-1234-5678', mail: 'hanako.yamada@example.com', zip: '100-0005', pref: '東京都', city: '千代田区丸の内', addr: '1-2-3 サンプルマンション101' };
const PREFS = '北海道 青森県 岩手県 宮城県 秋田県 山形県 福島県 茨城県 栃木県 群馬県 埼玉県 千葉県 東京都 神奈川県 新潟県 富山県 石川県 福井県 山梨県 長野県 岐阜県 静岡県 愛知県 三重県 滋賀県 京都府 大阪府 兵庫県 奈良県 和歌山県 鳥取県 島根県 岡山県 広島県 山口県 徳島県 香川県 愛媛県 高知県 福岡県 佐賀県 長崎県 熊本県 大分県 宮崎県 鹿児島県 沖縄県'.split(' ');

const S = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ic = {
  close: S('<path d="M6 6l12 12M18 6L6 18"/>'),
  back: S('<path d="M15 5l-7 7 7 7"/>'),
  flash: S('<path d="M13 2 5 13.5h6L10 22l8-11.5h-6z"/>'),
  check: S('<path d="M5 12.5l4.2 4.2L19 7"/>'),
};
const sleep = ms => new Promise(r => setTimeout(r, ms));
class Stop extends Error {}

export function render() {
  return { html: '<div class="scr rg" id="rg"></div>', mount };
}

function mount(el) {
  const root = el.querySelector('#rg');
  /* 画面を離れたら以降の演出を止める */
  const wait = async ms => { await sleep(ms); if (!root.isConnected) throw new Stop(); };
  (async () => {
    try {
      await scanPhase(root, wait);
      await formPhase(root, wait);
    } catch (e) { if (!(e instanceof Stop)) throw e; }
  })();
}

/* ---------- ① バーコード読み取り ---------- */
async function scanPhase(root, wait) {
  const [x0, y0, x1, y1] = CAM.win, pc = (v, t) => `${(v / t * 100).toFixed(3)}%`;
  const corners = (() => { /* 読み取り枠の四隅。写真の白い枠(太さ約5px・腕の長さ約41px)を太さ6の緑で覆い隠す */
    const L = 41, c = 2.5, d = [];
    for (const [x, y, sx, sy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) d.push(`M${x + sx * c} ${y + sy * L}V${y + sy * c}H${x + sx * L}`);
    return d.join('');
  })();
  root.className = 'scr rg rg-scan';
  root.innerHTML = `
    <header class="rg-top"><a class="x" href="#/member/home" aria-label="閉じる">${ic.close}</a><h1>会員カードを読み取る</h1><span class="fl">${ic.flash}</span></header>
    <div class="rg-cam" style="aspect-ratio:${CAM.w}/${CAM.h}">
      <img class="feed" src="${IMG}scan_camera.jpg" alt="カメラに映った会員カード" draggable="false">
      <div class="win" style="left:${pc(x0, CAM.w)};top:${pc(y0, CAM.h)};width:${pc(x1 - x0, CAM.w)};height:${pc(y1 - y0, CAM.h)}"><i class="laser"></i></div>
      <svg class="ov" viewBox="0 0 ${CAM.w} ${CAM.h}" preserveAspectRatio="none" aria-hidden="true">
        <path class="cn" d="${corners}"/>
        <polygon class="hit" points="${CAM.bar.map(p => p.join(',')).join(' ')}"/>
      </svg>
      <div class="flash"></div>
    </div>
    <div class="rg-msg">
      <p class="hint" id="rg-hint">会員カードのバーコードを枠内に合わせてください</p>
      <div class="got" id="rg-got"><span class="ok">${ic.check}</span><div><b>読み取りました</b><span class="no">${CARD_NO}</span></div></div>
      <p class="sub">読み取ったカード番号で会員登録を始めます</p>
    </div>`;
  const cam = root.querySelector('.rg-cam');
  await wait(60);
  cam.classList.add('on');                      /* カメラ起動(暗転から明るく・ピント合わせ) */
  await wait(700);
  cam.classList.add('scanning');                /* 赤いレーザーが上下に動く */
  root.querySelector('#rg-hint').textContent = '読み取り中…';
  await wait(1900);
  cam.classList.remove('scanning'); cam.classList.add('hit');  /* 検出:枠とバーコードが緑に */
  /* 音と振動は、画面をタップしたあと(ブラウザが許可する状態)のときだけ */
  if (!navigator.userActivation || navigator.userActivation.hasBeenActive) { beep(); try { navigator.vibrate && navigator.vibrate(60); } catch { /* noop */ } }
  root.classList.add('done');
  await wait(1500);
}

/* 読み取り音(鳴らせない環境では何もしない) */
function beep() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const ac = new AC(), o = ac.createOscillator(), g = ac.createGain();
    o.type = 'square'; o.frequency.value = 2400; g.gain.value = 0.035;
    o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + 0.09);
    setTimeout(() => { ac.close().catch(() => {}); }, 400);
  } catch { /* noop */ }
}

/* ---------- ② 会員登録フォーム(自動入力) ---------- */
const opt = (vals, sel, ph) => `<option value="">${ph}</option>${vals.map(v => `<option${String(v) === sel ? ' data-pick' : ''}>${v}</option>`).join('')}`;
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => String(a + i));

async function formPhase(root, wait) {
  root.className = 'scr rg rg-form';
  root.innerHTML = `
    <header class="rg-hdr"><a class="back" href="#/member/home" aria-label="戻る">${ic.back}</a><h1>会員登録</h1><span></span></header>
    <ol class="rg-steps"><li class="ok"><i>${ic.check}</i>カード読み取り</li><li class="on"><i>2</i>お客様情報</li><li><i>3</i>登録完了</li></ol>
    <div class="rg-body">
      <div class="rg-auto" id="rg-auto"><span class="spin"></span><p><b>自動入力しています</b>読み取ったカードの情報から、お客様情報を入力しています</p></div>
      <section class="rg-card"><img src="${IMG}scan_card.jpg" alt="" draggable="false"><div><span>会員カード番号</span><b>${CARD_NO}</b><em>${ic.check}読み取り完了</em></div></section>
      <form class="rg-f" id="rg-f" autocomplete="off" novalidate>
        <div class="fld" data-f="name"><label>お名前<i>必須</i></label><div class="two"><input id="r-sei" placeholder="姓" readonly><input id="r-mei" placeholder="名" readonly></div></div>
        <div class="fld" data-f="kana"><label>フリガナ<i>必須</i></label><div class="two"><input id="r-seik" placeholder="セイ" readonly><input id="r-meik" placeholder="メイ" readonly></div></div>
        <div class="fld" data-f="birth"><label>生年月日<i>必須</i></label><div class="ymd"><select id="r-y" disabled>${opt(range(1930, 2012).reverse(), P.y, '----')}</select><span>年</span><select id="r-m" disabled>${opt(range(1, 12), P.m, '--')}</select><span>月</span><select id="r-d" disabled>${opt(range(1, 31), P.d, '--')}</select><span>日</span></div></div>
        <div class="fld" data-f="sex"><label>性別<i class="opt">任意</i></label><div class="seg"><label><input type="radio" name="sex" value="m" disabled><span>男性</span></label><label><input type="radio" name="sex" value="f" disabled><span>女性</span></label><label><input type="radio" name="sex" value="n" disabled><span>回答しない</span></label></div></div>
        <div class="fld" data-f="tel"><label>電話番号<i>必須</i></label><input id="r-tel" inputmode="tel" placeholder="例）090-1234-5678" readonly></div>
        <div class="fld" data-f="mail"><label>メールアドレス<i>必須</i></label><input id="r-mail" type="email" inputmode="email" placeholder="例）sample@example.com" readonly></div>
        <div class="fld" data-f="zip"><label>郵便番号<i>必須</i></label><div class="zip"><input id="r-zip" inputmode="numeric" placeholder="例）100-0005" readonly><button type="button" class="zbtn" id="r-zbtn" disabled>住所を検索</button></div></div>
        <div class="fld" data-f="pref"><label>都道府県<i>必須</i></label><select id="r-pref" disabled>${opt(PREFS, P.pref, '選択してください')}</select></div>
        <div class="fld" data-f="city"><label>市区町村<i>必須</i></label><input id="r-city" placeholder="例）千代田区丸の内" readonly></div>
        <div class="fld" data-f="addr"><label>番地・建物名<i>必須</i></label><input id="r-addr" placeholder="例）1-2-3 〇〇マンション101" readonly></div>
        <label class="agree" id="r-agreebox"><input type="checkbox" id="r-agree" disabled><span>会員規約・個人情報の取り扱いに同意する</span></label>
        <button class="rg-submit" type="submit" id="r-submit" disabled>登録する</button>
      </form>
    </div>`;
  const $ = s => root.querySelector(s);
  const fld = k => root.querySelector(`.fld[data-f="${k}"]`);
  /* 送信は自動入力が終わって同意にチェックが入っているときだけ受け付ける */
  let ready = false;
  $('#rg-f').addEventListener('submit', e => { e.preventDefault(); if (ready && $('#r-agree').checked) donePhase(root); });
  const focus = async k => {
    root.querySelectorAll('.fld.cur').forEach(f => f.classList.remove('cur'));
    const f = fld(k); f.classList.add('cur'); f.scrollIntoView({ block: 'center', behavior: 'smooth' }); await wait(380);
  };
  const doneF = k => { const f = fld(k); f.classList.remove('cur'); f.classList.add('ok'); };
  const type = async (sel, text, ms = 85) => {
    const i = $(sel); i.classList.add('typing');
    for (const ch of text) { i.value += ch; await wait(ms + (ch.charCodeAt(0) % 3) * 18); }
    i.classList.remove('typing'); await wait(120);
  };
  const pick = async (sel) => { const s = $(sel); s.classList.add('flashy'); s.value = s.querySelector('[data-pick]').value; await wait(260); s.classList.remove('flashy'); };

  await wait(650);
  await focus('name'); await type('#r-sei', P.sei, 140); await type('#r-mei', P.mei, 140); doneF('name');
  await focus('kana'); await type('#r-seik', P.seiK); await type('#r-meik', P.meiK); doneF('kana');
  await focus('birth'); await pick('#r-y'); await pick('#r-m'); await pick('#r-d'); doneF('birth');
  await focus('sex'); root.querySelector(`input[name="sex"][value="${P.sex}"]`).checked = true; await wait(350); doneF('sex');
  await focus('tel'); await type('#r-tel', P.tel, 60); doneF('tel');
  await focus('mail'); await type('#r-mail', P.mail, 42); doneF('mail');
  await focus('zip'); await type('#r-zip', P.zip, 70);
  const zb = $('#r-zbtn'); zb.classList.add('press'); await wait(380); zb.classList.remove('press'); doneF('zip');
  /* 郵便番号から住所を補完(都道府県・市区町村は一度に入る) */
  fld('pref').classList.add('cur'); fld('city').classList.add('cur'); fld('pref').scrollIntoView({ block: 'center', behavior: 'smooth' });
  await wait(300); await pick('#r-pref'); $('#r-city').value = P.city; $('#r-city').classList.add('flashy'); await wait(450); $('#r-city').classList.remove('flashy');
  doneF('pref'); doneF('city');
  await focus('addr'); await type('#r-addr', P.addr, 65); doneF('addr');
  const agree = $('#r-agreebox'); agree.scrollIntoView({ block: 'center', behavior: 'smooth' }); await wait(420);
  $('#r-agree').checked = true; agree.classList.add('ok'); await wait(350);

  /* 自動入力おわり:手で直せるようにして「登録する」を押せるようにする */
  root.querySelectorAll('input[readonly]').forEach(i => { i.readOnly = false; });
  root.querySelectorAll('select, input[type=radio], input[type=checkbox], #r-zbtn').forEach(i => { i.disabled = false; });
  const auto = $('#rg-auto'); auto.classList.add('fin');
  auto.innerHTML = `<span class="ok">${ic.check}</span><p><b>自動入力が完了しました</b>内容をご確認のうえ「登録する」を押してください</p>`;
  const sub = $('#r-submit'); sub.disabled = false; sub.classList.add('ready'); ready = true;
  const agreeBox = $('#r-agree');
  agreeBox.addEventListener('change', () => { sub.disabled = !agreeBox.checked; sub.classList.toggle('ready', agreeBox.checked); agree.classList.toggle('ok', agreeBox.checked); });
  sub.scrollIntoView({ block: 'center', behavior: 'smooth' });
}

/* ---------- ③ 登録完了 ---------- */
function donePhase(root) {
  const name = `${root.querySelector('#r-sei').value} ${root.querySelector('#r-mei').value}`.trim() || `${P.sei} ${P.mei}`;
  root.className = 'scr rg rg-done';
  root.innerHTML = `
    <header class="rg-hdr"><span></span><h1>会員登録</h1><span></span></header>
    <ol class="rg-steps"><li class="ok"><i>${ic.check}</i>カード読み取り</li><li class="ok"><i>${ic.check}</i>お客様情報</li><li class="on"><i>${ic.check}</i>登録完了</li></ol>
    <div class="rg-fin">
      <div class="tick">${ic.check}</div>
      <h2>会員登録が完了しました</h2>
      <p><b>${name.replace(/[<>&"]/g, '')}</b> 様<br>ご登録ありがとうございます。</p>
      <div class="code"><span>あなたの会員コード</span><b>${MEMBER_CODE}</b><small>ホーム画面や画面下の「会員コード」からいつでも表示できます</small></div>
      ${answered() ? '<button type="button" class="rg-home" data-go="#/member/home">ホームへ</button>' : `<div class="rg-sv"><b>最後に1分だけ(任意)</b><p>お買い物のスタイルについて6問お聞きします。答えると、あなた向けの30円引きクーポンが2枚届きます。答えなくても登録はこれで完了です。</p>
        <button type="button" class="rg-home" data-go="#/member/survey">答える(6問・約1分)</button><button type="button" class="rg-skip" data-go="#/member/home">スキップしてホームへ</button></div>`}
    </div>`;
  /* 登録画面の履歴を置き換えて進む(戻るでカード読み取りの演出が最初から流れないように) */
  root.querySelectorAll('[data-go]').forEach(b => { b.onclick = () => location.replace(b.dataset.go); });
  window.scrollTo(0, 0);
}
