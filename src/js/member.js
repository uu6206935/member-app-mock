/* member.js — コンビニアプリ(会員証)の再現。実機スクリーンショットのレイアウト・画像に合わせて組んでいる。
   画像はすべて実機(@3x)からの切り出しなので srcset の 3x 指定で原寸表示になる */
import * as P from './persona.js';

/* 会員コードは架空のサンプル番号(実在の会員番号は使わない) */
export const CODE = '1234 5678 9012 345 678';
const SRC = n => (n.startsWith('LOGO:') ? `src/img/logos/${n.slice(5)}.png` : `src/img/sej/${n}.png`);
/* src を付けると 1x 候補扱いになり等倍画面で3倍に表示されるので、srcset(3x) だけにする */
const im = (n, cls = '', alt = '') => `<img class="${cls}" srcset="${SRC(n)} 3x" alt="${alt}" draggable="false">`;

/* 擬似バーコード(コードを種にした決定的なバー幅パターン。見た目のみ) */
function barcodeSvg(code, w = 300, h = 78) {
  let s = 0; for (const c of code) s = (s * 31 + c.charCodeAt(0)) >>> 0;
  const rnd = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return (s % 1000) / 1000; };
  const bars = []; let x = 0;
  while (x < w) {
    const bw = [2, 2, 2, 3, 3, 5][Math.floor(rnd() * 6)];
    bars.push(`<rect x="${x}" y="0" width="${Math.min(bw, w - x)}" height="${h}" fill="#000"/>`);
    x += bw + [2, 2, 3, 3, 4, 5][Math.floor(rnd() * 6)];
  }
  return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">${bars.join('')}</svg>`;
}

const S = d => `<svg viewBox="0 0 24 24">${d}</svg>`;
const ic = {
  menuF: S('<path d="M3.7 5.5h16.6M3.7 12h16.6M3.7 18.5h16.6"/>'),
  bellF: S('<circle cx="12" cy="2.6" r="1.1"/><path d="M12 3.7c-3.4 0-5.9 2.7-5.9 6.2v6.6h11.8V9.9c0-3.5-2.5-6.2-5.9-6.2z"/><path d="M2.9 17.6h18.2" stroke-width="2.2"/><path d="M10.2 19.6a1.8 1.8 0 0 0 3.6 0"/>'),
  menuIn: S('<path d="M2 5h20M2 12h20M2 19h20"/>'),
  bellIn: S('<path d="M12 3c-3.4 0-5.6 2.7-5.6 6.2v3.6c0 1.4-.9 2.6-2.2 3.4L3 17h18l-1.2-.8c-1.3-.8-2.2-2-2.2-3.4V9.2C17.6 5.7 15.4 3 12 3z"/><path d="M4.5 15.2h15"/><path d="M9.8 19.2a2.2 2.2 0 0 0 4.4 0"/>'),
  disc: '<svg viewBox="0 0 10 18"><path d="M1 1l8 8-8 8"/></svg>',
  chevR: S('<path d="M9 5l7 7-7 7"/>'),
  chevL: S('<path d="M15 5l-7 7 7 7"/>'),
  close: S('<path d="M6 6l12 12M18 6L6 18"/>'),
  search: S('<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5l5 5"/>'),
};
const badge = n => `<span class="sj-badge">${n}</span>`;

/* ---------- 共通パーツ ---------- */
function nav(cur) {
  const t = (k, href, on, off, label) => `<a class="${cur === k ? 'on' : ''}" href="${href}">${im(cur === k ? on : off, 'ni')}<span>${label}</span></a>`;
  return `<nav class="sj-nav">
    ${t('home', '#/member/home', 'nav_home_on', 'nav_home_off', 'ホーム')}
    ${t('coupon', '#/member/coupon', 'nav_coupon_on', 'nav_coupon_off', 'クーポン･抽選')}
    <span class="gap"></span>
    ${t('products', '#/member/products', 'nav_search_on', 'nav_search_off', '在庫検索')}
    ${t('mypage', '#/member/mypage', 'nav_mypage_on', 'nav_mypage_off', 'マイページ')}
  </nav>
  <button class="sj-codebtn" type="button" data-code>${im('nav_barcode', 'bc')}<span>会員コード</span></button>`;
}
function codeModal() {
  return `<div class="sj-modal" id="codemodal" hidden>
    <div class="m-card m-title">会員コード</div>
    <div class="m-card m-code">
      <p>※店員に「画面に表示されているバーコード」のスキャンをお申し付けください。</p>
      <div class="m-bar">${barcodeSvg(CODE, 220, 70)}</div>
      <div class="m-num">${CODE}</div>
    </div>
    <div class="m-card m-info">
      <h4>【お店の方へ】</h4>
      <p>本画面は精算前にスキャンしてください。<br>スキャンできない場合はインターネットボタンを押し番号を手入力してください。</p>
      <h4 class="mt">【必ずお読みください】</h4>
      <ul>
        <li>本画面はレジ精算前に店員にご提示ください。</li>
        <li>覗き見防止・破損防止用のシートが貼られている場合や、バックライトが点灯していない場合は、スキャンできないことがあります。</li>
        <li>精算中に会員コードが複数回スキャンされた場合は、最後にスキャンされた会員コードだけが有効です。</li>
        <li>本画面の偽造、複製、加工などの不正行為が行われた場合、無効となります。</li>
        <li>端末の故障などで本画面が表示できない場合は会員コードを使用できません。</li>
        <li>精算終了後のスキャンは無効です。会員コード画面を提示し忘れた場合は、後から会員コードをご利用いただくことはできません。</li>
      </ul>
    </div>
    <button class="m-close" type="button" id="closecode">${ic.close}</button>
  </div>`;
}
function drawer() {
  const tiles = [['menu_member', '会員登録', '#/member/register'], ['menu_mypage', 'マイページ', '#/member/mypage'], ['menu_coupon', 'クーポン', '#/member/coupon'], ['menu_campaign', 'キャンペーン', '#/member/coupon/campaign'],
    ['menu_stock', '商品在庫検索', '#/member/products'], ['menu_recommend', 'おすすめ情報'], ['menu_shop', '店舗検索'], ['menu_line', 'ID連携']];
  const guide = [['li_gear', 'アプリ各種設定'], ['li_guide', 'アプリの使い方ガイド'], ['li_question', 'よくある質問']];
  /* 和欧間は実機と同じく四分アキ(U+2005)を入れる */
  const svc = [['li_vpoint', 'V ポイントの利用設定をする'], ['li_paypay', 'PayPay で支払う'], ['li_doc', 'PayPay のサービスについて'], ['li_emoney', 'Apple Pay の電子マネーで支払う'],
    ['li_doc', 'Apple Pay の電子マネーについて'], ['li_people', 'お友達紹介キャンペーン'], ['li_cat', '宅急便をスマホで送る']];
  const row = ([n, t]) => `<a class="mrow" href="#"><span class="ri">${im(n)}</span><span class="t">${t}</span>${ic.disc}</a>`;
  return `<aside class="sj-drawer" aria-label="メニュー">
    <div class="tiles">${tiles.map(([n, t, h]) => `<a class="mtile" href="${h || '#'}" data-close>${im(n, 'tic')}<span>${t}</span></a>`).join('')}</div>
    <h3>設定・ガイド</h3><div class="list">${guide.map(row).join('')}</div>
    <div class="sep"></div>
    <h3>各種サービス</h3><div class="list">${svc.map(row).join('')}</div>
  </aside>`;
}
/* 画面の外枠:スライドする本体(.sj-page)+ドロワー+会員コードモーダル */
function shell(cls, flow, fixed, cur) {
  return `<div class="scr sj ${cls}">
    <div class="sj-page"><div class="sj-flow">${flow}</div>${fixed}${nav(cur)}<a class="sj-shade" href="#" aria-label="メニューを閉じる" data-close></a></div>
    ${drawer()}${codeModal()}
  </div>`;
}
function mountShell(el) {
  const root = el.querySelector('.sj');
  const page = el.querySelector('.sj-page');
  const modal = el.querySelector('#codemodal');
  el.querySelectorAll('[data-code]').forEach(b => { b.onclick = () => { modal.hidden = false; }; });
  el.querySelector('#closecode').onclick = () => { modal.hidden = true; };
  let y = 0;
  const open = e => { e.preventDefault(); y = window.scrollY; page.style.setProperty('--y', `${y}px`); root.classList.add('dopen'); };
  const close = e => {
    if (!root.classList.contains('dopen')) return;
    if (e && e.currentTarget.getAttribute('href') === '#') e.preventDefault();
    root.classList.remove('dopen'); window.scrollTo(0, y);
  };
  el.querySelectorAll('[data-menu]').forEach(b => { b.onclick = open; });
  el.querySelectorAll('[data-close]').forEach(b => { b.addEventListener('click', close); });
  el.querySelectorAll('[data-dismiss]').forEach(b => { b.onclick = () => { b.closest('.sj-notice').hidden = true; }; });
  /* お買い物タイプ診断の操作(案内カードを閉じる・タイプ別クーポンのオン/オフ・回答の削除)。変えたら画面を作り直す */
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    e.preventDefault();
    const act = b.dataset.act;
    /* 案内カードを閉じるときは、画面を作り直さずにカードだけ外す(閉じたほかのお知らせが戻らないように) */
    if (act === 'sv-dismiss') { P.dismiss(); b.closest('.sv-invite')?.remove(); return; }
    if (act === 'sv-off') P.setOff(!P.load().off);
    else if (act === 'sv-reset') {
      if (!window.confirm('回答とお買い物タイプを削除します。タイプ別クーポンはなくなります(今までのクーポンはそのまま使えます)。よろしいですか？')) return;
      P.reset();
    } else return;
    const y = window.scrollY;
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    window.scrollTo(0, y);
  });
  /* 作り込んでいない画面(href="#" のリンク・data-home のボタン)はホームを表示する。
     すでにホームにいるときは、メニューやモーダルを閉じて先頭に戻す */
  root.addEventListener('click', e => {
    const t = e.target.closest('a[href="#"], [data-home]');
    if (!t || t.hasAttribute('data-menu') || t.classList.contains('sj-shade')) return;
    e.preventDefault();
    if (location.hash === '#/member/home') {
      root.classList.remove('dopen'); modal.hidden = true;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      location.hash = '#/member/home';
    }
  });
}
const payCard = () => `<a class="sj-paycard" href="#">${im('ic_wallet', 'w')}<span>決済を登録</span></a>`;
function innerHeader(title, cls = '') {
  return `<header class="sj-ihdr ${cls}"><a class="hamb" href="#" data-menu aria-label="メニュー">${ic.menuIn}</a><h1>${title}</h1><a class="bell" href="#" aria-label="お知らせ">${ic.bellIn}${badge(27)}</a></header>`;
}
const lotteryCard = (pic = 'lottery_small', cls = '') => `<div class="sj-lot ${cls}">
  <div class="top">${im(pic, 'pic')}<div class="dt">${im('ic_clock_orange', 'clk')}<span class="y">2026</span><span class="d">12/10 <small>まで</small></span></div></div>
  <p>１等ダイヤモンド０．１ｃｔが毎日７名様に当たる抽選！</p>
  <a class="lbtn" href="#">抽選に参加する</a>
</div>`;

/* ---------- データ ---------- */
const TABS = [['tab_rank', 'ランク'], ['LOGO:brand', '会員コード', 1], ['LOGO:paypay', 'PayPay'], ['LOGO:emoney', '電子マネー'], ['tab_mile', 'マイル']];
const GRID = [['grid_coupon', 'クーポン', '#/member/coupon'], ['grid_campaign', 'キャンペーン', '#/member/coupon/campaign'], ['grid_stock', '商品在庫<br>検索', '#/member/products'],
  ['grid_favshop', 'お気に入り<br>店舗'], ['grid_favitem', 'お気に入り<br>商品'], ['grid_recommend', 'おすすめ<br>情報']];
const RANK = [
  ['rank1', 'badge1', 'ブロッコリーチキンエッグ', '357円 (税込 385.56円)'],
  ['rank2', 'badge2', '味付き半熟ゆでたまご', '98円 (税込 105.84円)'],
  ['new3', 'badge3', 'ポテトサラダ', '178円 (税込 192.24円)'],
];
const NEWP = [
  ['new1', '味付海苔おにぎり　海老<br>マヨネーズ', '220円 (税込 237.60円)'],
  ['new2', 'にんにく推しサンドおむすびフライドチキン', '298円 (税込 321.84円)'],
  ['prod_bento1', '肉の旨みを味わえる<br>弁当', '698円 (税込 753.84円)'],
];
const INFO = [
  ['info_diamond', '毎日抽選：ダイヤモンド 0.1ct<br>が当たる！'],
  ['info_lineorder', '【予約】LINEミニアプリで<br>も注文できます'],
  ['info_smoothie', 'スムージー半額クーポンがもら<br>える♪'],
  ['info_osechi', 'お近くの店舗で便利に受取り'],
  ['info_mazesoba', 'にんにく背脂が絡んだワシワシ<br>麺をがっつり！'],
  ['info_omusubi', 'スパイスとガーリックマヨネー<br>ズが味の決め手'],
];

/* ---------- お買い物タイプ診断の入口(任意。×で閉じると30日は出さない) ---------- */
const tvars = k => `--tc:${P.TYPES[k].color}`;
const sparkSvg = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.3 6.2 6.2 2.3-6.2 2.3L12 19.5l-2.3-6.2L3.5 11l6.2-2.3z"/></svg>';
function typeLine(st) {
  if (P.inviteVisible(st)) {
    return `<div class="sv-invite"><span class="ic">${sparkSvg}</span><div class="tx"><b>お買い物タイプ診断</b><p>任意・6問。答えると、あなた向けの30円引きクーポンが2枚増えます</p></div><a class="go" href="#/member/survey">答える</a><button type="button" class="x" data-act="sv-dismiss" aria-label="案内を閉じる">${ic.close}</button></div>`;
  }
  if (P.active(st)) {
    return `<a class="sv-chip" href="#/member/survey" data-ai-private style="${tvars(st.type)}"><span class="t"><b>${P.TYPES[st.type].name}</b>のあなた向けクーポンがあります</span><span class="go">タイプを見る</span></a>`;
  }
  return '';
}

/* ---------- ホーム ---------- */
function home() {
  const st = P.load(), mine = P.myCoupons(st);
  const tab = ([n, label, on]) => `<a class="${on ? 'on' : ''}" ${on ? 'data-code' : 'href="#"'}>${im(n, 'ti')}<span>${label}</span><i></i></a>`;
  const flow = `
  <div class="sj-hero">
    <div class="sj-card">
      <div class="left">${im('hdr_medal', 'medal')}<a class="rankup" href="#">${im('rankup_banner')}</a></div>
      <div class="right">
        ${im('LOGO:brand', 'logo')}
        <div class="bcd" data-code>${barcodeSvg(CODE, 300, 70)}</div>
        <div class="num">${CODE}</div>
        <div class="tabs">${TABS.map(tab).join('')}</div>
      </div>
      <button class="sj-arr l" type="button" aria-label="前へ">${ic.chevL}</button>
      <button class="sj-arr r" type="button" aria-label="次へ">${ic.chevR}</button>
    </div>
  </div>
  <div class="sj-grid">${GRID.map(([n, l, h]) => `<a href="${h || '#'}">${im(n, 'gi')}<span>${l}</span></a>`).join('')}</div>
  <div class="sj-promos">${im('promo_vpoint')}${im('promo_haitoku')}${im('promo_chiikawa')}</div>
  <a class="sj-more" href="#">すべてを見る</a>

  <section class="sj-sec bt" id="sec-coupon">
    <h2 class="sj-h">あなたへのおすすめクーポン</h2>
    <p class="sj-cnt r"><em>${1 + mine.length}件</em>のクーポンを保有しています</p>
    ${typeLine(st)}
    <div class="sj-cprow${mine.length ? ' multi' : ''}">
      <a class="cp" href="#/member/coupon">${im('coupon_tag', 'tag')}${im('coupon_puree', 'cpbn')}</a>
      ${mine.map(c => `<a class="cp mine" href="#/member/coupon" data-ai-private style="${tvars(c.type)}"><span class="sv-tag">あなた向け</span>${P.couponHtml(c, 'sm')}</a>`).join('')}
      <a class="sj-circ" href="#/member/coupon">${ic.chevR}</a>
    </div>
    <a class="sj-more" href="#/member/coupon">すべてを見る</a>
  </section>

  <section class="sj-sec bt" id="sec-lottery">
    <div class="sj-hrow"><h2 class="sj-h">抽選ゲーム・特典選択など</h2><a class="g" href="#/member/coupon/campaign">すべてを見る</a></div>
    <p class="sj-cnt r lot">1件あり</p>
    <div class="sj-lotrow">${lotteryCard()}<a class="sj-circ" href="#/member/coupon/campaign">${ic.chevR}</a></div>
  </section>

  <section class="sj-sec sj-grey" id="sec-rank">
    <p class="sj-kick">人気商品をチェック！</p>
    <div class="sj-hrow"><h2 class="sj-h">売れ筋ランキング</h2><a class="sj-pill" href="#/member/products">ランキングをもっと見る ${ic.chevR}</a></div>
    <p class="sj-cat">惣菜・サラダ</p>
    <div class="sj-hscroll">${RANK.map(([p, b, n, pr]) => `<a class="sj-pcard" href="#/member/products">${im(b, 'rk')}<div class="ph">${im(p)}</div><b>${n}</b><span>${pr}</span></a>`).join('')}</div>
  </section>

  <section class="sj-sec sj-grey bt" id="sec-new">
    <div class="sj-hrow"><div><p class="sj-kick">気になる商品をチェック！</p><h2 class="sj-h">おすすめ新商品</h2></div><a class="sj-pill" href="#/member/products">新商品をもっと見る ${ic.chevR}</a></div>
    <div class="sj-hscroll">${NEWP.map(([p, n, pr]) => `<a class="sj-pcard" href="#/member/products"><div class="ph">${im(p)}</div><b>${n}</b><span>${pr}</span></a>`).join('')}</div>
  </section>

  <section class="sj-sec" id="sec-info">
    <div class="sj-hrow"><h2 class="sj-h">おすすめ情報</h2><a class="g" href="#">すべてを見る</a></div>
    <div class="sj-info">${INFO.map(([p, t]) => `<a href="#">${im(p)}<span>${t}</span></a>`).join('')}</div>
  </section>
  <div class="sj-endpad"></div>`;
  const fixed = `<a class="sj-fbtn hamb" href="#" data-menu aria-label="メニュー">${ic.menuF}</a>
    <a class="sj-fbtn bell" href="#" aria-label="お知らせ">${ic.bellF}${badge(27)}</a>${payCard()}`;
  return { html: shell('sj-home', flow, fixed, 'home'), mount: el => mountShell(el) };
}

/* ---------- クーポン・抽選 ---------- */
const CAMP = [
  ['2026', '12/13', '対象の日清どん兵衛を買うたびに５０円引きクーポンプレゼント！'],
  ['2026', '12/14', '伊藤園 黒豆茶を買うたびに５０円引きクーポンプレゼント！'],
  ['2026', '12/15', '対象のカゴメ 野菜生活を買うたびに３０円引きクーポンプレゼント！', 'D'],
  ['2026', '12/18', '対象のアサヒ 十六茶を買うたびに５０円引きクーポンプレゼント！'],
];
function coupon(sub) {
  const tab = sub[1] === 'campaign' ? 'campaign' : 'coupon';
  const st = P.load(), mine = P.myCoupons(st);
  const myCard = c => `<div class="sj-cpcard mine" data-ai-private style="${tvars(c.type)}">
      <button type="button" class="x">${ic.close}</button>
      <div class="top">${P.couponHtml(c, 'lg')}
        <div class="side"><span class="limit mine">${P.TYPES[c.type].name}向け</span><span class="exp">${im('ic_clock_green')}有効期限</span><b>${c.limit}</b><a class="det" href="#">詳細</a></div>
      </div>
      <div class="use"><button type="button" class="u1" data-home>使う</button><button type="button" class="u2" data-home>まとめて使う</button></div>
    </div>`;
  /* キャンペーン:タイプに合うもの(いまは野菜ジュース→情報キャッチ派だけ)に「あなたにおすすめ」を付ける。並び順は変えない */
  const camp = CAMP.map(r => ({ r, mine: P.active(st) && r[3] === st.type }));
  const couponPane = `
    ${typeLine(st)}
    <div class="sj-notice"><span class="l">${im('ic_info')}</span><p>タップして「通知を許可」をオンにすると、クーポンやお得なキャンペーン情報のお知らせが届きます。</p><button type="button" class="x" data-dismiss aria-label="閉じる">${ic.close}</button></div>
    <div class="sj-cphead">
      <div><b><em>${1 + mine.length}</em>件のクーポン</b><a href="#">${im('ic_help', 'help')}<u>クーポンの使い方はこちら</u></a></div>
      <div class="btns"><button type="button">${im('ic_sort')}<span>新着順</span></button><button type="button">${im('ic_filter')}<span>すべて</span></button></div>
    </div>
    <div class="sj-cpcard">
      <button type="button" class="x">${ic.close}</button>
      <div class="top">${im('coupon_puree_big', 'cpbn')}
        <div class="side"><span class="limit">明日まで</span><span class="exp">${im('ic_clock_green')}有効期限</span><b>2026/12/11</b><a class="det" href="#">詳細</a></div>
      </div>
      <div class="use"><button type="button" class="u1" data-home>使う</button><button type="button" class="u2" data-home>まとめて使う</button></div>
    </div>
    ${mine.map(myCard).join('')}
    <a class="sj-trash" href="#">削除・使用済み・期限切れ</a>`;
  const campPane = `
    <div class="sj-hrow tight"><h2 class="sj-h hbig">抽選ゲーム・特典選択など</h2><span class="cnt"><b>1</b>件</span></div>
    ${lotteryCard('lottery_mid', 'wide')}
    <a class="sj-more orange" href="#">すべて表示する</a>
    <div class="sj-band"></div>
    <div class="sj-hrow tight"><h2 class="sj-h hbig">開催中のキャンペーン</h2><span class="cnt"><b>13</b>件</span></div>
    <div class="sj-camp">${camp.map(({ r: [y, d, t, k], mine: m }) => `<div class="c${m ? ' mine' : ''}">${m ? '<span class="rec" data-ai-private>あなたにおすすめ</span>' : ''}
      <div class="top">${im('camp_diamond', 'pic')}<div class="dt">${im('ic_clock_green', 'clk')}<span class="y">${y}</span><span class="d">${d} <small>まで</small></span></div></div>
      <p>${t}</p><i class="pbar"></i><div class="ft"><span>あと<b>1</b>コ</span><a href="#">詳細</a></div></div>`).join('')}</div>`;
  const flow = `${innerHeader('クーポン・抽選')}
    <div class="sj-tabs2"><a class="${tab === 'coupon' ? 'on' : ''}" href="#/member/coupon">クーポン</a><a class="${tab === 'campaign' ? 'on' : ''}" href="#/member/coupon/campaign">キャンペーン</a></div>
    <div class="sj-ibody ${tab}">${tab === 'coupon' ? couponPane : campPane}</div>`;
  const fixed = tab === 'coupon' ? `<a class="sj-matome" href="#">${im('ic_matome')}<span>まとめて使う</span></a>` : '';
  return { html: shell('sj-inner', flow, fixed, 'coupon'), mount: el => mountShell(el) };
}

/* ---------- 商品(在庫検索) ---------- */
const PROD = [
  ['prod_onigiri', '味付海苔おにぎり　海老<br>マヨネーズ', '220円 (税込 237.60円)'],
  ['prod_sandwich', 'にんにく推しサンドおむすびフライドチキン', '298円 (税込 321.84円)'],
  ['prod_bento1', '肉の旨みを味わえる弁当', '698円 (税込 753.84円)'],
  ['prod_bento2', 'フライドチキン御飯', '598円 (税込 645.84円)'],
];
function products() {
  const flow = `${innerHeader('商品')}
    <div class="sj-tabs2 three"><a class="on" href="#/member/products">商品一覧</a><a href="#">お気に入り</a><a href="#">ランキング</a></div>
    <div class="sj-ibody prod">
      <div class="sj-area"><span>現在の地域</span><b>東京都</b><a href="#">変更する</a></div>
      <div class="sj-search">${ic.search}<span>商品名で検索　例）おにぎり　鮭</span></div>
      <div class="sj-catrow">${ic.chevL}<div class="cats"><a class="on">新商品</a><a>おにぎり･お寿司</a><a>お弁当</a><a>麺類</a><a>パン</a></div>${ic.chevR}</div>
      <div class="sj-seg"><a class="on">今週の新商品</a><a>来週の新商品</a></div>
      <div class="sj-plist">${PROD.map(([p, n, pr]) => `<div class="c">${im('ic_heart_outline', 'fav')}<div class="ph">${im(p)}</div><p>${n}<b>${pr}</b></p><a href="#">在庫のある店舗を探す</a></div>`).join('')}</div>
    </div>`;
  return { html: shell('sj-inner', flow, '', 'products'), mount: el => mountShell(el) };
}

/* ---------- マイページ ---------- */
/* お買い物タイプ:未回答なら診断への案内、回答済みならタイプの確認・やり直し・オフ・削除 */
function myType() {
  const st = P.load();
  if (!st.type) {
    return `<a class="sj-ban survey" href="#/member/survey"><div><h3><span class="ic">${sparkSvg}</span>お買い物タイプ診断</h3><p>任意の6問・約1分。答えると<br>あなた向けクーポンが2枚増えます</p></div>${P.icon('new', 'art')}</a>`;
  }
  const t = P.TYPES[st.type], how = { answer: '回答から判定', pick: 'ご自分で選択', demo: 'デモ用に指定' }[st.how] || '';
  return `<section class="sv-my" data-ai-private style="${tvars(st.type)}">
    <h3>お買い物タイプ</h3>
    <div class="cur"><b>${t.name}</b><span>${st.at || ''} ${how}</span></div>
    <div class="acts"><a href="#/member/survey">結果を見る</a><a href="#/member/survey/redo">もう一度答える</a><a href="#/member/survey/pick">自分で選ぶ</a></div>
    <div class="tg"><span>タイプ別クーポンを受け取る</span><button type="button" class="sw" role="switch" aria-checked="${!st.off}" aria-label="タイプ別クーポンを受け取る" data-act="sv-off"></button></div>
    <button type="button" class="del" data-act="sv-reset">回答を削除する</button>
    <p class="note">回答はこの端末のこのブラウザの中にだけ保存しています(デモ)。削除すると、タイプ別クーポンはすぐになくなります。今までのクーポンとお礼のポイントはそのままです。</p>
  </section>`;
}
function mypage() {
  const flow = `${innerHeader('マイページ', 'my')}
    <div class="sj-ibody my">
      <h2 class="sj-h mytitle">抽選ゲーム・特典選択など</h2>
      <div class="sj-band10"></div>
      <div class="sj-hrow end"><a class="g" href="#/member/coupon/campaign">すべてを見る</a></div>
      <p class="sj-cnt r lot">1件あり</p>
      <div class="sj-lotrow">${lotteryCard()}<a class="sj-circ" href="#/member/coupon/campaign">${ic.chevR}</a></div>
      <div class="sj-hist">
        <a href="#">${im('mp_hist_shop')}<span>利用履歴（店舗）</span></a>
        <a href="#">${im('mp_hist_pref')}<span>利用履歴（都道府県）</span></a>
        <a href="#">${im('mp_medal')}<span>１２月買うほどランクアップチャレンジ</span></a>
      </div>
      ${myType()}
      <a class="sj-ban line" href="#"><div><h3>${im('mp_line_icon')}LINE と ID連携</h3><p>LINE と ID 連携すると、<br>おトクを見逃さない！</p></div>${im('mp_line_art', 'art')}</a>
      <div class="sj-sep"></div>
      <a class="sj-ban friend" href="#"><div><h3>${im('mp_friend_icon')}お友達紹介</h3><p>お友達を紹介して<br>特典をゲットしよう！</p></div>${im('mp_friend_art', 'art')}</a>
      <div class="sj-endpad"></div>
    </div>`;
  return { html: shell('sj-inner', flow, '', 'mypage'), mount: el => mountShell(el) };
}

/* 作り込んだ画面だけを返す。それ以外は null(main.js がホームへ戻す) */
export function render(sub) {
  const [screen, tab] = sub;
  if (sub.length > 2) return null;
  if (screen === 'home' && !tab) return home();
  if (screen === 'coupon' && (!tab || tab === 'campaign')) return coupon(sub);
  if (screen === 'products' && !tab) return products();
  if (screen === 'mypage' && !tab) return mypage();
  if (screen === 'menu' && !tab) {
    const r = home();
    return { html: r.html, mount(el) { r.mount(el); el.querySelector('[data-menu]').click(); } };
  }
  return null;
}

/* AI chat に渡すアプリ内の情報(画面に出ている内容と同じサンプル値) */
const plain = s => s.replace(/<br>/g, '').replace(/　/g, ' ');
export const DATA = {
  会員コード: CODE,
  クーポン: [{ 内容: '対象のピュレフルーツ いずれか1点 50円引き', 有効期限: '2026/12/11(明日まで)', 使い方: 'クーポン･抽選タブで「使う」を押し、会員コードと一緒にレジで提示' }],
  抽選ゲーム: [{ 内容: '１等ダイヤモンド0.1ctが毎日7名様に当たる抽選', 期限: '2026/12/10まで' }],
  開催中のキャンペーン件数: 13,
  開催中のキャンペーン_主なもの: CAMP.map(([y, d, t]) => ({ 内容: t, 期限: `${y}/${d}まで` })),
  売れ筋ランキング_惣菜サラダ: RANK.map(([, , n, p], i) => ({ 順位: i + 1, 商品: n, 価格: p })),
  おすすめ新商品: NEWP.map(([, n, p]) => ({ 商品: plain(n), 価格: p })),
  おすすめ情報: INFO.map(([, t]) => plain(t)),
  商品在庫検索の地域: '東京都',
};
