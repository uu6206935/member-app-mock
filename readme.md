# 会員証アプリ(コンビニ風)Web モック(UI習作)

**公開URL:** https://uu6206935.github.io/member-app-mock/

ビルド不要のバニラ ES Modules。`python -m http.server` などで配信して index.html を開く。
スマホ幅(390px前後)での表示を想定。PC ではブラウザの開発者ツールでスマホ表示にすると見やすい。

## 画面

実機のスクリーンショット(@3x)から切り出した画像で、会員証アプリの画面を再現したもの。

| 画面 | URL |
| --- | --- |
| ホーム(会員コード・ランク・クーポン・抽選・ランキング・新商品・お知らせ) | [#/member/home](https://uu6206935.github.io/member-app-mock/#/member/home) |
| メニュー(左から開くドロワー) | [#/member/menu](https://uu6206935.github.io/member-app-mock/#/member/menu) |
| クーポン・抽選 / クーポン | [#/member/coupon](https://uu6206935.github.io/member-app-mock/#/member/coupon) |
| クーポン・抽選 / キャンペーン | [#/member/coupon/campaign](https://uu6206935.github.io/member-app-mock/#/member/coupon/campaign) |
| 商品 | [#/member/products](https://uu6206935.github.io/member-app-mock/#/member/products) |
| マイページ | [#/member/mypage](https://uu6206935.github.io/member-app-mock/#/member/mypage) |
| 会員登録(バーコード読み取り → 自動入力 → 完了) | [#/member/register](https://uu6206935.github.io/member-app-mock/#/member/register) |

- ホームの「会員コード」ボタンでバーコードのモーダル、左上のメニューでドロワーが開く。
- **作り込んでいない画面**(リンク先がまだ無いボタン・メニュー項目)を押すと、ホームに戻る。ホームにいるときは先頭に戻る。存在しないURLもホームに戻る。

## 会員登録の演出

左上のメニュー →「会員登録」で始まる。カメラは使わず、写真で読み取りの様子を再現している。

1. **バーコード読み取り**: カメラ起動(ピント合わせ)→ 赤いレーザーが上下 → バーコードを検出して枠が緑に → 読み取った番号を表示
2. **お客様情報の自動入力**: 読み取ったカード番号をもとに、氏名・フリガナ・生年月日・性別・電話・メール・郵便番号・住所を順に入力(郵便番号から住所を補完)し、規約に同意
3. **登録完了**: 「登録する」を押すと完了画面 → ホームへ

- 入力内容はすべて架空のサンプル(山田 花子 / example.com)。どこにも送信しない。
- 自動入力が終わると欄を手で直せる。途中で × や戻るを押すと演出はその場で止まる。
- 写真: `src/img/reg/scan_camera.jpg`(カメラ部分を切り出し)、`src/img/reg/scan_card.jpg`(カードの縮小表示)
- コード: `src/js/register.js`、スタイル: `src/css/register.css`

## AI chat

左下の「AI chat」ボタンで半画面(「全画面」で切り替え)のチャットが開く。画面を移動しても会話と開閉状態は残る。

- いま見ている画面、クーポン・抽選・キャンペーン・新商品・会員コード・会員登録などに答える。
- サーバ側(`/api/chat`)は含まれていないため、GitHub Pages ではルールベースの簡易応答で動く。生成AIにつなぐ場合は、同じパスに中継サーバを置く(APIキーはサーバ側だけに置く)。
- コード: `src/js/ai.js`、スタイル: `src/css/ai.css`

## ファイル構成

- `index.html` … 入口
- `src/js/main.js` … ルーター(`#/member/...`)と AI chat のドック
- `src/js/member.js` … ホーム・メニュー・クーポン・商品・マイページ・会員コード
- `src/css/base.css` … リセットと画面の外枠、`src/css/member.css` … 会員証アプリの見た目
- `src/img/sej/`(画面の部品。sRGB に変換済み)、`src/img/logos/`(ロゴ。アプリのロゴは `brand.png`、ファビコンは `brand_icon.png`)

## 注意

- 数値・商品・クーポン・会員コード(1234 5678 9012 345 678)はすべて架空のサンプル。認証・取引・決済は行わない。
- ロゴ・画像は社内インターン用途で使用許可を得たもの。
- 画像の中のコンビニのロゴ(商品パッケージ・バナー・アイコン)は、すべてアプリのロゴ(`brand.png`)に差し替えている。画像やテキストの中の日本語の店名も「当店」「コンビニ」「店舗」などに置き換えている。
- 以前同じフォルダにあった銀行アプリ(三井住友信託銀行)の画面は、このリポジトリには含めていない。
