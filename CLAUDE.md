# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

（以下、リポジトリ内のコードを扱う際のガイダンス）

## 概要

日本語の Web デザイン・アプリ・AI 制作スタジオ「Linplan」のポートフォリオサイト。静的 HTML のみで構成され、ビルドツールやパッケージマネージャーは利用しない。**ブランド表記は「Linplan」（頭文字のみ大文字）で統一**（旧「LinPlan」「linplan」表記は廃止。ロゴ・フッター・タイトル・OGP・JSON-LD すべて同表記。URL・ドメインの `linplan.jp` のみ小文字のまま）。

**実際に表示されるデザインは Linplan デザインシステム（DS）の「クリーム紙（lifted cream paper）」**＝落ち着いたクリーム背景＋ドット、手書き風見出し（Klee One）、テラコッタ／オリーブ／タンの配色、フラットで柔らかいカード。これは **2 層構成**で実現している：

1. 各 HTML に残る旧「V4 スクラップブック」由来の共通コンポーネント CSS を、**共有 `base.css`** に集約（全ページが読み込む）。
2. その後に読む **共有 `theme.css`（DS スキン）** がカスケード順（最後に読込）で上書きし、スクラップブックの washi テープ／ポラロイド傾け／blob 等を打ち消してクリーム紙の見た目を出す。

つまり CSS は **`base.css`（共通コンポーネントライブラリ）＋ `theme.css`（DS スキン）の 2 つの外部ファイルを全ページで共有**し、**ページ固有の CSS だけ**を各 HTML のインライン `<style>` に残す。JS は各 HTML にインラインの vanilla JS（依存なし）＋ **共通 `theme.js`**（ナビのスクロール状態）。外部アニメーションライブラリには依存しない。

## 動作確認

ビルド・テスト・lint コマンドは存在しない。各 HTML ファイルをブラウザで開いて確認する。ただし **`base.css` / `theme.css` / `theme.js` / `fonts/` を相対パスで読み込む**ため、`file://` 直開きよりも**ローカルサーバー経由（例：`npx http-server` や `python -m http.server`）が確実**（`.claude/launch.json` に `portfolio` 設定あり）。フォントはセルフホスト（`fonts/`）のためオフラインでも表示される。

**Lighthouse の Performance 計測は `node tools/serve-gzip.js`（gzip 配信、既定 8080 番）で行う** — 本番の GitHub Pages は gzip 圧縮で配信するが、`npx http-server` は非圧縮のためスコアが実態より 20 点以上低く出る。計測コマンドは `npx lighthouse http://localhost:8080/ --preset=desktop`（2026-07 時点でトップ 92〜93、他ページ 91〜95）。

**見た目を変えない CSS リファクタの検証**は、`preview_eval` で全要素の computed style を移行前後で比較するダイジェスト方式が確実（スクリーンショット比較に頼らない。「どの定義が実際に効いているか」を直接見る）。

## 外部依存

- **共有ローカルファイル（全 20 ページが相対パスで読込）** — 新規ページ追加時は必ず 3 つとも入れる（＋下記 Web フォントの preload 5 行セット）：
  - `base.css` … 共通コンポーネント CSS ライブラリ（ルートは `base.css`、blog / area は `../base.css`）。**インライン `<style>` より前、`theme.css` より前**に置く。
  - `theme.css` … DS スキン。**`<head>` 内・インライン `<style>` と `base.css` の後・`</head>` の前**（最後に読込して上書きする設計）。ルートは `theme.css`、blog / area は `../theme.css`。
  - `theme.js` … 共通ナビ用スクリプト（スクロールで `.site-nav` に `.past-hero` を付与、現在ページ表示、**FAQ アコーディオンのキーボード操作対応**＝`.faq-q` に `role="button"`/`tabindex` を付与し Enter/Space で開閉）。`</body>` 直前。ルートは `theme.js`、blog / area は `../theme.js`。
- **Web フォント（セルフホスト・サブセット済み woff2）** — `Klee One`（400;600）/ `Zen Kaku Gothic New`（400;500;700）を **`fonts/` 配下の woff2** で配信する（Google Fonts CDN・`preconnect` は全廃済み。旧 `Noto Sans JP` / `Space Grotesk` も廃止済み）。仕組みは次のとおり：
  1. **1 書体を文字のまとまりごとに分割**している（2026-12-28。以前は全ページで 5 ファイル約 1.3MB を読み、スマホのトップの LCP が約 9 秒だった）。`*.core.woff2`（多くのページ共通）/ `*.home` / `*.area` / `*.main`（主要ページ）/ `*.blog` と、残りの文字の `*.subset.woff2`。割り当ては `tools/font-chunks.json`（英数字は `text-transform: uppercase` の見出しでも使うので、必ず全部 `core` に入れる）。
  2. **`@font-face` は `base.css` 冒頭**の `font-face:start`〜`end`（自動生成。手で直さない）。`unicode-range` で、そのページに出てくる文字のファイルだけが読み込まれる。`*.subset` は範囲指定なしで先に置く受け皿なので、**新しい文字は `font-chunks.json` に無くても `*.subset` から表示される**。`font-chunks.json` を変えたときだけ `python tools/subset-fonts.py --css` で `base.css` も作り直す（通常の再実行では `base.css` は変わらない）。
  3. **各 HTML の `<head>` に `*.core.woff2` 5 つぶんの `<link rel="preload" as="font" type="font/woff2" ... crossorigin>`** を置く（`base.css` の直前。`index.html` と `area/funabashi.html` は、そのページで使う `*.home` / `*.area` 等も足す）。パスは階層で変える：ルート `fonts/`、blog / area `../fonts/`、404.html のみルート相対 `/fonts/`。**新規ページ追加時はこの 5 行セットをコピーする**（`crossorigin` を忘れると二重ダウンロードになる）。
  - `tools/subset-fonts.py` の `--layout-features` から `halt` / `chws` を外さない（行末の「）」の詰めが効かなくなり、見出しの折り返しが変わる）。
  - `Klee One`（`--hand`）= 手書き風の見出し・ボタン・ロゴ
  - `Zen Kaku Gothic New`（`--font` / `--en`）= 本文・英字ラベル
  - **再生成**：`pip install fonttools brotli` して `python tools/subset-fonts.py`（元 TTF は google/fonts から自動取得）。Zen は全 HTML/CSS/JS から使用文字を自動収集するので**文章を追加・変更したら再実行**するだけでよい。Klee は `tools/klee-chars.txt` の文字＋かな・約物のみ収録（1 グリフが重いため最小化）なので、**見出し・ボタン等（`--hand` 系）に新しい漢字を使ったら `tools/klee-chars.txt` に追記して再実行**する（漏れるとその文字だけ Zen Kaku フォールバックになる）。

    **症状**：見出しの中で**その文字だけ太く・角張って見える**。「一部だけ太字になっていてダサい」という見え方をするが、原因は `<b>` ではなくサブセット漏れなので、`<b>` を疑う前にこちらを確認する（2026-07 に `面`・`寄`・`初`・`近`・`隣`・`伺`・`志`・`野`・`川`・`鎌`・`谷`・`八`・`外`・`苦`・`¥`・`／` の16文字が漏れていた）。

    **漏れの検出方法**（目視に頼らない）：ローカルサーバーを立てて、全ページを iframe で読み込み → 各テキストノードと `::before`/`::after` の computed `font-family` が `Klee One` 始まりのものだけ文字を収集 → 各文字を canvas に「Klee One → Zen Kaku」と「Zen Kaku のみ」の2通りで描画し、**ピクセルが完全一致したらフォールバック＝サブセット漏れ**と判定する。全角文字は幅が同じなので `measureText` の幅比較では判定できない。

    **`✓`（U+2713）だけは直せない** — `tools/klee-chars.txt` に記載済みだが Klee One の元フォントにグリフが無いため、サブセットに入らず常に Zen Kaku で描画される（`pricing.html` の `.choice li::before` 等）。記号なので見た目の実害はない。
- **Google Tag Manager（GTM）** — 全 20 ページの `<head>`（viewport 直後）に計測スニペット、`<body>` 直後に noscript 版を設置。コンテナ ID は `GTM-5DVGF39S`。**新規ページを追加するときは、この 2 スニペットを必ず同じ位置に入れる**（入れ忘れると計測が欠落する）。
- **メインランドマーク（`<main>`）** — 全 20 ページとも、本文を `<main>` で囲む（モバイルメニュー閉じ `</div>` の直後に `<main>`、`<footer class="site-footer">` の直前に `</main>`）。ナビ（`.site-nav`）・モバイルメニュー・フッターは `<main>` の**外**に置く（ランドマークを入れ子にしない）。**新規ページ追加時も必ず入れる**（無いと Lighthouse の「Document does not have a main landmark」で減点される）。`<main>` はブロック要素なので見た目は変わらない。
- GSAP / SplitType / ScrollTrigger などの外部ライブラリは **使用しない**（旧 `css/` `js/vendor/` は撤去済み。リビールは自前の `IntersectionObserver` で実装）。
- **連絡先メールは `c.tsuboyama@linplan.jp` で統一**（JSON-LD・特商法・プライバシーポリシー・フッター・mailto すべて）。個人 Gmail を使うのは Formspree の通知先だけ。**新規ページ・記事でも Gmail を書かない**。
- **公開対象からの除外は `_config.yml` の `exclude`**（GitHub Pages＝Jekyll はフロントマターのない `.md` などもそのまま配信するため、`CLAUDE.md` と `tools` を外している）。公開したくないファイルをリポジトリ直下に置くときはここに追記する。`.` で始まるフォルダ（`.claude/` `.github/`）はもともと配信されない。

## ページ一覧（20 ページ ＋ 404.html）

| ファイル | 役割 |
|---|---|
| `index.html` | トップページ — Hero / Subscription（制作費無料のサブスク型の紹介。金額は `pricing.html` と同期させる） / About Me / Problem / Why us / Services / Works / Process / FAQ / CTA（2026-11 に Instagram 欄は works.html へ移設、Blog 欄・Area 欄は削除。対面エリアの案内は CTA に統合） |
| `about.html` | 私について（プロフィール詳細・Service Map（成長ストーリー）） |
| `services.html` | サービス紹介 |
| `aeo-geo.html` | AEO / GEO（生成AI最適化）解説ページ |
| `ai-taisaku.html` | 船橋のAI対策（既存サイトにも頼めるAI対策サービス。料金：診断無料／3万・7万・12万円〜）。`aeo-geo.html`＝標準で入っている設計の説明と相互リンク |
| `works.html` | 制作実績ギャラリー（現在の掲載は Original Products / Sample Works｜見本サイト の 2 グループ。Practice Works は非掲載） |
| `pricing.html` | 料金プラン |
| `estimate.html` | 料金シミュレーター（予算から／やりたい内容から）。入口は `pricing.html` のボタン |
| `faq.html` | よくあるご質問 |
| `contact.html` | お問い合わせフォームページ |
| `privacy.html` | プライバシーポリシー |
| `tokushoho.html` | 特定商取引法に基づく表記（販売事業者・価格・支払・契約期間・解約条件などの法定表記） |
| `area/funabashi.html` | 地域ページ（船橋市内の対面サポート・対応エリア）。**共有ファイルは blog と同じく `../` 参照** |
| `blog/index.html` | 相談室（ブログ一覧）— 公開記事カード＋「近日公開」プレースホルダー |
| `blog/hp-cost-2026.html` | ブログ記事「個人事業主のホームページ作成費用はいくら？相場・維持費・補助金」 |
| `blog/how-to-order-website.html` | ブログ記事（ホームページ発注の進め方） |
| `blog/aeo-vs-seo.html` | ブログ記事（AEO と SEO の違い） |
| `blog/wordpress-vs-original.html` | ブログ記事（WordPress と独自制作の比較） |
| `blog/sme-ai-search-ready.html` | ブログ記事（中小企業の AI 検索対応） |
| `blog/cited-by-chatgpt.html` | ブログ記事（ChatGPT に引用されるには） |
| `blog/funabashi-seitai.html` | ブログ記事（船橋の整体院のHP集客）— 地域×業種の記事 |
| `404.html` | 404 エラーページ（GitHub Pages 用。`noindex`・sitemap 対象外・OGP なし。**共有ファイルはルート相対パス**（`/base.css` `/theme.css` `/theme.js`、フォント preload も `/fonts/...`）で参照する — どの階層の URL でも表示されるため） |

ナビ／モバイルメニューのリンク構成は全ページ共通：私について（about）/ サービス（services）/ AI対策（ai-taisaku）/ AEO・GEO（aeo-geo）/ 制作実績（works）/ 料金（pricing）/ よくある質問（faq）/ BLOG（blog/index.html。**ヘッダーの表示名は「BLOG」**、フッターは「相談室」のまま）/ 無料で相談！（contact、CTA ボタン）。フッターはこれに AEO・GEO対応とは（aeo-geo）/ **船橋のホームページ制作（トップ `./`。blog・area は `../`、404 は `/`）** / 対応エリア・対面サポート（area/funabashi.html）/ プライバシーポリシー（privacy）/ 特定商取引法に基づく表記（tokushoho）/ Instagram（`https://www.instagram.com/linplan.wb/`、別タブ）を加えた構成。

**「船橋のホームページ制作」という文字のリンクは必ずトップ（`index.html`）に向ける**（「船橋 ホームページ制作」の評価をトップに集める方針。2026-09 までは全ページのフッターから area/funabashi.html に向いており、逆向きのシグナルになっていた）。area/funabashi.html へのリンクは「対応エリア・対面サポート」など内容どおりの文字にする。

## ディレクトリ構成

```
/
├─ index.html / about.html / services.html / aeo-geo.html / works.html /
│  pricing.html / faq.html / contact.html / privacy.html / tokushoho.html / 404.html
├─ base.css               共通コンポーネント CSS ライブラリ（冒頭に @font-face×5。全ページ共有）
├─ theme.css              DS スキン（最後に読込して上書き。全ページ共有）
├─ theme.js               共通ナビ用スクリプト（全ページ共有）
├─ fonts/                 セルフホストの Web フォント（サブセット済み woff2。
│                          KleeOne-{Regular,SemiBold} / ZenKakuGothicNew-{Regular,Medium,Bold}）
├─ tools/
│   ├─ subset-fonts.py    fonts/ の再生成スクリプト（fonttools + brotli が必要）
│   ├─ klee-chars.txt     Klee One に収録する文字リスト（--hand 系で新しい漢字を使ったら追記）
│   ├─ serve-gzip.js      Lighthouse 計測用の gzip 配信サーバー（本番 GitHub Pages 相当）
│   ├─ build-wp-theme.py  WordPress 版テーマの生成スクリプト（wordpress/linplan.zip を出力）
│   └─ wp-theme/          WordPress 版テーマの手書き部分（functions.php / single.php / inc/ など）
├─ wordpress/             WordPress 版の生成物（linplan/ と linplan.zip。git・Pages とも対象外）
├─ area/
│   └─ funabashi.html      地域ページ（船橋）。共有ファイルは `../` 参照
├─ blog/
│   ├─ index.html          相談室（ブログ一覧）
│   └─ *.html              ブログ記事（hp-cost-2026 / how-to-order-website /
│                          aeo-vs-seo / wordpress-vs-original /
│                          sme-ai-search-ready / cited-by-chatgpt /
│                          funabashi-seitai）
├─ CLAUDE.md
├─ CNAME                  GitHub Pages のカスタムドメイン（`linplan.jp`）。消すと独自ドメインが外れる
├─ _config.yml            GitHub Pages の配信除外（exclude: CLAUDE.md / tools）
├─ sitemap.xml / robots.txt
├─ images/
│   ├─ *.webp             制作物・イラスト画像（studyreport / tsukimi / practice-* / hero-consult / profile 等。HTML はすべて WebP を参照）
│   └─ ogp.png            OGP 共有用（PNG 必須のため残す）
└─ 分析送信用/ + 分析送信用.zip   旧サイトの分析用アーカイブ（編集不要・サイト本体とは無関係）
```

## アーキテクチャ

各 HTML の `<head>` の読込順は **`base.css` → そのページ固有のインライン `<style>`（数ブロック）→ `theme.css`** で、この順序＝カスケードがデザインを決める。`theme.css` が最後なので、同詳細度なら `theme.css` が勝つ（旧スクラップブックを打ち消して DS の見た目を出す）。

- **共通コンポーネント（ナビ・モバイルメニュー・FAB・フッター・リビール・各種カード）の CSS は `base.css` に集約**。共通部分を直すときは `base.css` 1 ファイルだけ直せばよい（旧来の「18 ファイルにインライン重複」は解消済み）。最終的な見た目の調整・上書きは `theme.css`。
- **ページ固有の CSS だけ**を各 HTML のインライン `<style>` に残す（例：`pricing` のオプション表、`index` の hero／flow-step／menu、`blog` の記事本文スタイル）。
- **エントランスアニメーションはページの `<body>` 冒頭のインライン `<style>`**（ローダー `#lp-loader` は全ページ廃止済み）。トップは transition ＋ `.anim` クラス解除方式（ナビ・ヒーロー・About Me）、サブページは keyframes（`lpEnterNav`＝ナビ、`lpEnter`＝ページ見出し）で、いずれも「ナビが上から降り、見出しが下からフェードアップ」する同じ演出。
- `!important` は **`base.css` と `theme.css` 合わせて 2 個まで削減済み**（`.site-nav__cta` が高詳細度の `.site-nav__links a` を上書きする必要分のみ）。むやみに増やさない。

JS は各 HTML 末尾のインライン（依存なし・IIFE・`DOMContentLoaded` 後に起動。`prefers-reduced-motion` 尊重）＋ 共通の `theme.js`（ナビのスクロール状態）。

### CSS カスタムプロパティ（デザイントークン）

**トークンの「真実」は `theme.css` の `:root`**。`base.css` の `:root` にも同名トークンがあるが、後勝ちで `theme.css` が上書きするため、実際に効くのは `theme.css` の値（下記）。例外：`--ease` は `theme.css` に無く `base.css` の `:root` が供給する。

```
--ink:        #1F2838   /* 文字色（インク） */
--ink-soft:   #56607A
--paper:      #FDFBF5   /* クリーム紙 */
--orange:     #C24A33   /* メインアクセント＝テラコッタ */
--orange-deep:#A23A26
--on-accent:  #FDFBF5   /* アクセント上の文字色（ほぼ白） */
--yellow:     #B6926A   /* タン（フッター地など） */
--teal:       #6B6A40   /* オリーブ（サブアクセント） */
--font:  'Zen Kaku Gothic New'  /* 本文 */
--hand:  'Klee One'             /* 手書き風見出し・ボタン */
--en:    'Zen Kaku Gothic New'  /* 英字・ラベル */
--ease:  cubic-bezier(.2,.8,.2,1)   /* base.css 由来 */
--container: 1200px
```

背景は `body` に `#FDFBF5` ベース＋ radial-gradient のドットパターン（`theme.css` が `!important` で指定）。

印刷スタイル（`@media print`）は **`theme.css` 末尾**に配置（ナビ・FAB 等を非表示、`.reveal` を強制表示。カスケード最後の `theme.css` に置くことで `body` 背景の `!important` にも勝てる）。

### 共通コンポーネントパターン

- **エントランスアニメーション** — 全ページ共通（ローダーは廃止）。読み込み時にナビが上からフェードイン、ページ見出し（トップは `.lnhero__*`＋About Me、サブページは `.phero` / `.post-head` / `.blog-hero`）が下から時差フェードアップ。`prefers-reduced-motion` では無効。
- **ナビ（`.site-nav`）** — `position: fixed`。`theme.css` により **PC では中央寄せのフローティング「ピル」型ヘッダー（ロゴ＋テキストリンク）**、狭幅（≤1040px）ではロゴ＋ハンバーガー（`.hamburger`）に切り替わる。スクロール状態は `.scrolled`（インライン JS）と `.past-hero`（共通 `theme.js`）で管理。`.site-nav__cta` の文字色（クリーム）と本文フォントは `base.css` / `theme.css` 双方の `!important` で確定（高詳細度の `.site-nav__links a` を上書きするため）。
- **モバイルメニュー（`.mobile-menu`）** — 全画面オーバーレイ。ハンバーガーで開閉し、リンク／× ／ Esc で閉じる。
- **フローティング Contact ボタン（`.fab`）** — 右下に fixed。ヒーローを抜けると `.is-revealed` で出現。
- **フッター（`.site-footer`）** — ロゴ＋タグライン＋ナビ＋連絡先。
- **リビールアニメーション** — `.reveal` 要素が `IntersectionObserver`（閾値 12%）で `.is-visible` を取得しフェードイン。`.reveal-d1` / `.reveal-d2` でディレイ。
- **スクラップブック装飾は `theme.css` が打ち消し済み** — `base.css` には旧 V4 の washi テープ（`.tape`）／紙シート／押しピン／blob／ポラロイド傾けの定義が残っているが、`theme.css` がこれらを無効化（`display:none` やフラット化）し、**フラットなクリーム紙カード**として描画する。装飾を復活させたい場合は `theme.css` 側の打ち消しを外す。
- **ポラロイド / ブラウザフレーム** — Works の作品カード（`theme.css` で傾きを除去しフラット化）。`.polaroid__shot` / `.browser__shot` はスクロール可能で、`scroll-hint` バッジを JS で付与する。

### FAQ アコーディオン

`index.html` と `faq.html` の `.faq-item` は、`.faq-q` クリックで `.open` をトグルし `.faq-a` の `max-height` を開閉する。

## お問い合わせフォーム（Formspree 接続済み）

`contact.html` の submit ハンドラ（`#contactForm`）は `fetch()` で Formspree（`action="https://formspree.io/f/xvzldalg"`、`method="POST"`）へ非同期送信する。HTML5 バリデーション（`checkValidity` / `reportValidity`）通過後に送信し、成功で `#formDone`（完了メッセージ）、失敗で `#formError`（mailto: 導線つき）を表示する。送信中はボタンを `disabled` にして「送信中…」表示。`localStorage` の「気になっている点」から本文をプレフィルする機能もある。連絡先メールは実値（`tsubochihiroyama2230@gmail.com`、本文中およびページ内に mailto: リンクあり）。**送信先を変える場合は `<form>` の `action` の Formspree ID を差し替える**。

### プラン／サービスのプレフィルは「ハッシュ」で渡す（クエリ禁止）

`pricing.html` の「このプランで相談する」5本と `services.html` の導線3本は、**`contact.html#plan=…` / `contact.html#service=…`**（`?` ではなく `#`）でリンクする。`contact.html` の JS は `location.hash` と `location.search` の**両方**を読む（`param()` ヘルパー）ため、旧 `?plan=` 形式のブックマークも動く。

**クエリ（`?plan=`）に戻してはいけない** — クエリは Google にとって別 URL なので、`contact.html` の重複 URL が9種類生まれる。実際に `https://linplan.jp/contact.html?plan=custom` が単独でインデックスされ、検索から来た人のフォームに「カスタム」が勝手に選択される状態になった（2026-07 に修正）。ハッシュは URL の一部として索引されないのでこの問題が起きない。

新しいプラン導線を足すときは **`#plan=` の値が `contact.html` の `<select id="plan">` の `<option value>` に必ず存在すること**を確認する（存在しないと `sel.value` が空になり、プラン未選択で着地する。`monthly-premium` が実際にこれで抜けていた）。同様に `#service=` の値は `input[name=topic]` の `value`（`web` / `app` / `ai` / `renewal` / `other`）と一致させる。

## 料金シミュレーター（estimate.html）

- **月額の決まり（2026-12-30）**：ライト 9,900円（1ページ）／スタンダード 16,500円（3ページまで）／プレミアム 30,000円（5ページまで）。初期設定費用3万円は全プラン共通で、「初期費用0円」とは書かない。**「制作費は0円」（各プランのページ数まで）と書き、すぐ近くに初期設定費用3万円を必ず添える。月額は公開後の管理・更新・保守の料金と説明し、「制作費は月額に込み」とは書かない**（契約期間のあとに値下げを求められるのを防ぐため。本人の決定）。足せるのはページ（1つ2万円、合計5ページまで）とライトのインスタ連携（5,500円）だけ。**編集できる画面はスタンダードから、予約とネットショップ（商品の登録は10点まで、超える分は別途見積もり）はプレミアムだけ**で、下のプランに追加料金では足せない（2027-01-01 本人の決定）。ライトから見守りに変えたあとの更新は、1回ごとの見積もり。**プランは規模と機能で分ける（2027-01-01 本人）**：ライト＝更新機能なしの HTML（Cloudflare に置く）／スタンダード＝更新機能あり（microCMS＋Cloudflare。WordPress も可）／プレミアム＝予約・ネットショップ機能つき。6ページ以上は別途見積もり。2年目からはどのプランも「見守り」5,000円に変えられる（すべて税別）。
- **金額は「9,900円（税抜）」の形で表示し、税込の金額を小さく添える**（2027-01-02 本人の決定。`TAXED` / `withTax()` / `yen2()`。税込は税抜×1.1）。`pricing.html` の各プランの金額にも `.inc-tax` で添えてある。計算とご予算の入力は税抜。サイトの表記は「税別」ではなく**「税抜」**にそろえる（ブログの既存記事は「税別」のまま）。
- 金額は **`pricing.html` に載せているものだけ**を使う（末尾スクリプトの `ONCE` / `MONTH` / `INIT` / `LATER` / `AI`、すべて税別）。**料金・ページ数・含まれる内容を変えたら `estimate.html` も必ず直す**。協業先がお客様に出す金額と比べられてしまうため、料金ページに載せていない単価は書かず「別途お見積もり」と表示する。
- **全画面のアプリとして見せるページなので、サイトのナビ・モバイルメニュー・CONTACT 欄・フッター・`theme.js` は置かない**（本人の希望。このページだけの例外）。上のバー（閉じる＝`pricing.html`／質問の一覧／最初から）と下のバー（戻る・金額・次へ）を固定し（**結果の画面では下のバーを出さない**。内容が隠れるため。相談ボタンは `.est-sum` の中に置く）、広い画面では右に図や金額を出す。見出しも Klee ではなく Zen Kaku。
- 上のバーはサイトのナビと同じ「クリーム色の丸いヘッダー」（1000px 未満は丸い枠なし）。**下のバー（`.est-foot`）も同じ見た目にそろえる**（白い帯にしない）。**ロゴと「料金シミュレーター」を押すと最初の画面に戻る**（`#estHome`。選んだ内容は残す。「最初から」は内容も消す）。
- **押すと次へ進むカード（`.est-card`。支払い方・規模など）は、前に選んだものにも色をつけず、マウスをのせたときだけオレンジにする**（2027-01-02 本人の決定。「やりたいこと」などの複数選ぶタイルは、選択中のオレンジのまま）。画面が変わった直後は `#estApp` に `.is-still` を付け、マウスが実際に動くまでホバーの色を出さない。ホバーの色を足すときは `:where(.est-app:not(.is-still))` を付ける。
- 画面は **1画面1問のアプリ型**。順番は `flow()`、各画面の中身は `SCREEN`、計算は `plan()` / `both()` / `fit()`。ブラウザの「戻る」は `history.pushState` で1つ前の質問に戻る（URL は変えない）。
- 「やりたい内容から」は、**最初に開くページ（トップページ）に載せるもの（`s.top`。金額には影響しない）→ 別のページに分けるもの（`s.pages`。ページ数＝金額に影響）** の順に選ぶ。横の見取り図は `sketch()`。そのあと **公開後の更新のしかた（`s.care` / `CARE`）** を聞き、答えで買い切り／月額のどちらを先に見せるかと、必要なプランが決まる。
- 「予算から」の順番は、**買い切り・月額とも 支払い方 → 予算（月額は規模）→ やりたいこと → 結果**（2027-01-02 本人の決定）。**月額は予算ではなく規模（`MONTH` の `size`）で選ぶ**。
- **買い切りの「やりたいこと」は、予算に入るものだけ押せる**（`goalsByBudget()`）。予算が足りないものは灰色にし、「予算があと〇円あると選べます」と出す。計算は `fit()`：1ページの制作費＋初期設定費用に機能を足し、残りの予算でページを分ける。**買い切りはプランを分けず、1ページ10万円、2ページ目から1ページ2万円ずつ足す**（2027-01-02 本人の決定。ミニ・スターター・スタンダードは廃止。`plan()` の `more` / `page`、上限は `ONCE.max`。アプリや独自の仕組みを作る「カスタム」80万円〜は `pricing.html` / `services.html` に残し、シミュレーターでは扱わない）。同じ金額を `pricing.html`（`#onetime` / `#pages` / `#addon` / 総額の表 / JSON-LD）・`tokushoho.html`・`contact.html`・ブログの費用記事2本にも書いている。
- 買い切りの「やりたいこと」の画面では、**公開後の更新・保守（つけない／見守り／ライト。`s.keep`）も選べる**（2027-01-02 本人の依頼）。毎月の料金なので、予算には含めない。
- **買い切りに足す機能と、いっしょに頼めることの金額は `FEATS` / `ASKS`**（2027-01-02 本人の依頼で、時給3,500円×工数から決めた。編集画面4万／インスタ3万／予約3万／ネットショップ10万／レポートと打ち合わせ 月1万。名刺1万〜／撮影3万〜／文章 1ページ1万〜／Googleマップ1万〜／SNS 月3万〜／広告 月2万〜。ロゴとチラシの作成は受けないので載せない）。`pricing.html` の `#addon` とオプション一覧にも載せているので、変えるときは両方直す。
- **月額の「やりたいこと」は、選んだ規模で選べるものだけ押せる**。選べないものは隠さず、灰色と鍵のマークで「プレミアムで選べます」のように見せる（`goalsBySize()`。必要なプランは `needs()` が `FEATS` の番号から決める）。画面の上に選んだ規模と料金を出し、その場で切り替えられる。規模を下げて選べなくなったものは計算から外し、結果の画面でそのことを伝える（`lost`）。ページに分けきれない内容は、トップページに載せる（`c.top`）。
- 「予算から」の支払い方の画面は、買い切りと月額を **「どんな方に合うか」（`FIT`）と、同じ項目の表（`versus()`）** で対比させる。**この画面では金額を出さず**、月額に「おすすめ」を付ける（本人の希望）。買い切りにも保守を付けられる（2026-12-31 本人の決定。**内容も金額も月額と同じ**で、見守り 5,000円／ライト 9,900円、税別。最低契約期間はなく、1か月単位でやめられる（2027-01-01 本人の決定）。`KEEP()`、選択は `s.keep`。`pricing.html#keep` と同期）。月額の解約時の買い取り料金は未定なので「別途お見積もり」と書く。
- 結果の画面は、**左に料金と相談ボタンの1枚（`.est-sum`。PC では付いてくる）、右にその料金でやること（`.est-do`：作るページ／つける機能・設定／保守費用の内容（買い切りで保守なしのときは「公開したあと」）／いっしょに頼むこと）、下に注意書き**。スマホは料金が先、やることが後（2027-01-02 本人の希望「余白を生かして、情報を得やすく」で一新）。右側の各欄は `<details>` で閉じておき、押すと開く（2027-01-02 本人の希望。見出しの横にページ数や件数、いっしょに頼むことは足す金額を出す）。項目の（ ）の中は `part()` が小さい説明に分ける。高さの低いノートパソコンでも、料金と相談ボタンはスクロールなしで見えるようにする。**変更ボタン・ほかのプランとの比較・「いつ、いくら払うか」は置かない**（2027-01-02 本人の決定で削除。直すときは、上の質問の一覧か「前の質問に戻る」から）。料金は買い切り・月額とも **「制作費」「保守費用（月額）」「初期費用（設定費）」**を並べる（`r.costs`。本人の希望。**買い切りも、制作費とは別に初期設定費用3万円をもらう（2027-01-01 本人の決定）。「初期費用0円」と書かない**。予算と比べるときは制作費＋初期設定費用で計算する（`ONCE_MIN` / `fit()`）。AI対策だけは金額1つ）。`r.has` のうち公開後に行うものは `AFTER` の正規表現で振り分けるので、`MONTH` / `ALL` の文言を変えたら振り分けも確認する。
- 「やりたい内容から」の月額の結果は、その内容が入るプランのうち、1年目の費用がいちばん少ないものを出す（`monthly()`）。3年などの**合計金額は出さない**（本人の決定）。初めての人向けなので、専門用語だけの表記は避け、選択肢には `HINT` の説明を付ける。
- アイコンは **ICOOON MONO**（<https://icooon-mono.com/license/>。商用・加工可、報告不要、素材の再配布と直リンクは禁止）の SVG を `ICON` に埋め込んでいる。足すときも同じサイトから選び、画像ファイルとしては置かない。
- 結果の「相談する」は `contact.html#plan=…` に飛び、結果の文章を `localStorage` の `Linplan_estimate` で渡して本文に入れる（読んだら消す）。プランの `id` は `contact.html` の `<option value>` と一致させる。

## Instagram「最新のお知らせ」（GitHub Actions で自動更新）

`works.html`（制作実績）の Works セクションの後・CTA の前、`<!-- INSTA:START -->` 〜 `<!-- INSTA:END -->` の間は **`.github/workflows/instagram-feed.yml` が毎日 6:00 JST に自動で書き換える**（手で編集しない）。`.github/scripts/instagram-build.mjs` が Instagram Graph API から最新 6 件を取得し、画像を `insta/*.jpg`（＋`insta/posts.json`）に保存してカード HTML を生成、変化があった日だけ bot が main にコミットする。**ローカル作業前は必ず pull**（しないとコンフリクトする）。

- CSS は `base.css` 末尾の `.insta-grid` / `.insta-card`。**画像は 4:5（`aspect-ratio: 4 / 5`＋`object-fit: cover`）で表示**するので、投稿画像は 1080×1350 で作る（正方形の投稿は左右が約 10% ずつ切れる）。`<img>` には CLS 防止の `width="1080" height="1350"` をスクリプトが付ける。
- キャプションは Zen Kaku（本文）で描画されるため、works.html が変わった日はワークフロー内で `tools/subset-fonts.py` も実行して `fonts/` をコミットする（新しい漢字のサブセット漏れ対策）。
- トークンは `instagram-token-refresh.yml` が毎月 1 日に延長して Secrets `IG_ACCESS_TOKEN` を上書き（`GH_PAT` が必要。PAT の有効期限切れに注意）。
- 取得失敗時は index.html を変更しない（前回の表示が残る）。投稿 0 件ならセクションごと出さない。
- **ブログ記事がある投稿はカードのリンク先がブログ記事になる**（Instagram ではなく `blog/<slug>.html`、「ブログ記事を読む →」表示）。対象は ①本文に `linplan.jp/blog/<slug>.html` と書いた告知投稿 ②`blog/insta-articles.json` に載っている記事化済み投稿。記事ファイルがまだ無い（未公開）場合は Instagram へリンクし、公開後の次回実行で自動的に切り替わる。判定は `.github/scripts/insta-blog-link.mjs`（下の記事化ワークフローと共用）。

## Instagram 投稿 → ブログ記事の下書き（GitHub Actions・手動実行）

Actions の「Instagram to blog」を手動実行すると（入力欄に**投稿のURL**を貼ればその投稿、空欄なら最新の未記事化投稿。投稿IDでも可）、`.github/scripts/instagram-to-blog.mjs` が未記事化の最新投稿（本文 40 文字以上）を Claude API（`claude-sonnet-5`、Secrets `ANTHROPIC_API_KEY`）で記事化し、**`blog-draft/insta-<投稿ID>` ブランチの下書き PR** を出す（マージ＝公開）。1 回の実行で次をまとめて行う：

- `blog/<slug>.html` を生成 — **`blog/funabashi-seitai.html` の head・ナビ・フッター・著者欄・インライン CSS を型として流用**するため、このファイルを削除・改名しない（直すと以降の生成記事にも反映される）
- 投稿画像を `blog/img/insta-<ID>.jpg` に保存（Instagram の画像 URL は期限切れになるため）
- `blog/index.html` の featured の次にカード追加し、同ファイルの Blog JSON-LD の `blogPost` 先頭にも追加（写真付きは `.post-card__thumb--photo` で葉の装飾を消す）、`sitemap.xml` に追加（トップには Blog 欄が無いので触らない）
- 見出し等（Klee 描画）の新しい漢字を `tools/klee-chars.txt` に追記し、ワークフロー内で `tools/subset-fonts.py` を実行して `fonts/` も PR に含める
- 記事化済みの投稿を `blog/insta-articles.json` に記録（二重記事化防止）
- **本文に `linplan.jp/blog/…` を書いた投稿（既存記事の告知）は記事化の対象外**。ブログ記事を Instagram で告知するときは、キャプションに記事の URL を必ず書く（書かないと同じテーマの記事が二重に作られる）

**AI の文章はそのまま公開しない** — PR 説明欄の「確認が必要な点」とチェックリストを見て、事実・数字・言い過ぎを必ず人が確認する。

## WordPress 版（見本・ローカル確認用のテーマ Zip）

`python tools/build-wp-theme.py` で、静的サイトから WordPress テーマを生成して **`wordpress/linplan.zip`** に出力する（標準ライブラリのみ）。**本番（linplan.jp＝GitHub Pages）には一切関係しない**：`wordpress/` は `.gitignore` と `_config.yml` の `exclude` に入れてあり、コミットも配信もされない。Local などの WordPress で「外観 → テーマ → 新規追加 → テーマのアップロード」から入れて有効化すると、初回だけ固定ページ・カテゴリ・記事の取り込みと表示設定（ホームページ＝トップページ／投稿ページ＝相談室／パーマリンク `/blog/%postname%/`）が自動で行われる。

- **手で直すのは `tools/wp-theme/`（functions.php・single.php・inc/ など）と `tools/build-wp-theme.py` だけ**。`wordpress/linplan/` は生成物で、実行のたびに作り直される。サイトの文章・デザインを変えたら再実行するだけでよい。
- **固定ページ**は各 HTML を head／ナビ前／main／スクリプトに切り分けて `parts/{key}/*.php` に持つ（管理画面からは編集不可）。ナビ・フッターは `about.html` のものを `header.php` / `footer.php` に使う。
- **ブログ記事だけ「投稿」**として取り込む（`data/posts.json`）。段落・見出しは WordPress のブロック、表・リスト・FAQ などはカスタム HTML ブロック。著者欄・CTA・関連記事は `single.php` が出す。記事ページ共通の CSS・JS・著者欄は **`blog/funabashi-seitai.html` が型**（Instagram 記事化ワークフローと同じ）。
- 読込順（`base.css` → ページ固有 `<style>` → `theme.css`）は `wp_head` の優先度で再現している。**GTM は入れていない**（ローカル確認のアクセスを本番の計測に混ぜないため）。
- 検証は、WordPress Playground（`npx @wp-playground/cli server --mount-dir <wordpress\linplan> /wordpress/wp-content/themes/linplan`。Git Bash はパスを書き換えるので PowerShell で実行）で立ち上げ、静的サイトと computed style ダイジェストを比較する。Playground では存在しないルート直下の URL がトップへ 301 されるが、これは Playground 固有（`PHP_SELF` の値）でテーマの不具合ではない。

## Works の 3 カテゴリ運用ルール（重要）

`index.html` / `works.html` の Works は **Original Products / Sample Works / Practice Works** の 3 カテゴリで運用する（2026-09 に「Real Works｜制作実績」→「Sample Works｜見本サイト」へ改称。中身が見本サイトのみのため「制作実績」と書かない）。初めての実案件を載せるときは **「Client Works｜制作実績」を別グループとして新設**する。法令面（景表法・不正競争防止法・著作権・商標）とブランド面の両方を守るための運用ルール。

| カテゴリ | 内容 | 表記ルール |
|---|---|---|
| **Original Products** | 自社プロダクト（StudyReport / Tsukimi 等） | 自分が企画・実装したものに限る |
| **Sample Works** | 見本サイト（例：和食 -結 yui-） | 模写を混ぜない。「制作実績」と書かず「見本サイト」と明示する |
| **Practice Works** | 模写・学習作品 | **実在企業名・サービス名は使わない**。業種ベースのラベル（例：「Hospitality 模写サイト」「Medical 模写サイト」）で表示する |

### 禁止事項

- Practice Works に実在企業名を入れない（`alt` 属性も同様）。
- Practice Works を「制作実績」「公式サイト」と表記しない。「模写サイト」「学習作品」と明示する。
- Sample Works（および将来の Client Works）に模写を混ぜない。

実案件が発生したら「Client Works｜制作実績」グループを新設して掲載する。

### Own Site｜自社サイトでの成果（2026-11 新設）

Works の先頭（`works.html` / `index.html`）に、自社サイトで出た成果を `.results`（`base.css` 末尾。罫線区切りのお品書き風）で載せている。`ai-taisaku.html`（Our approach の下）に検索・AI の 2 件、`area/funabashi.html` の AI対策セクションに一文、`index.html` のヒーロー（料金の下の `.lnhero__rank`。`#results` の成果欄へリンク）に 1 行ある。

- **検索順位・AI の回答を載せるときは、確認日・確認方法（シークレットウィンドウ等）・「日時・地域・端末で変わる／同じ結果を約束しない」の注記を必ず添える**（景表法の誇大表示対策）。確認日は 4 ページの注記・本文とトップのヒーローに書いてあるので、変えるときは全部直す（「2026年」＋確認日で検索して漏れを確認）。検索語は省略せずそのまま書く（「船橋 ホームページ制作」と「船橋市 ホームページ制作」では順位が違う）。
- 順位が落ちたら放置せず、削除するか確認日つきの過去の実績として書き換える。
- お客様の案件の成果ではないので「制作実績」とは書かず、「自社サイトでの成果」と明示する。

## ブログ（相談室）の運用

`blog/` 配下が「中小企業のHP・IT・AI 相談室」。`blog/index.html` が記事一覧、`blog/hp-cost-2026.html` 以降が個別記事。デザイン・共通コンポーネントはルートのページと同一だが、共有ファイルは **`../base.css` / `../theme.css` / `../theme.js`**（1 階層上）で参照する（フォント preload も `../fonts/...`）。記事固有の本文スタイルは各記事の HTML 内インライン `<style>` に持つ。

- **リンクは相対パスで書く** — `blog/` 配下からルートのページへは、ルート相対ではなく `../about.html` `../contact.html` のような相対パスでリンクする（ブログ内の相互リンクは `index.html` / `hp-cost-2026.html` のようにファイル名のみ）。
- **記事を追加したら次の 3 箇所を必ず更新する**（トップの Blog 欄は 2026-11 に削除済み）：
  1. `blog/index.html` の記事一覧にカードを追加
  2. `sitemap.xml` に記事の URL を追加
  3. `blog/index.html` の `<head>` にある Blog JSON-LD の `blogPost` に追加（`headline` と `datePublished` は記事の `Article` JSON-LD からコピーする。新しい記事を先頭に）
- 記事ページには OGP / canonical / GTM の共通一式に加え、JSON-LD（`Article`。FAQ を含む記事は `FAQPage` も）を入れる。`hp-cost-2026.html` が雛形。
- **記事ヘッダーの日付は「公開・更新」を併記する** — `.post-head__meta` の先頭を `<span>公開 <time datetime="YYYY-MM-DD">YYYY.MM.DD</time></span><span>更新 <time datetime="YYYY-MM-DD">YYYY.MM.DD</time></span>` にする（本文を一度も更新していない記事は更新日＝公開日）。`instagram-to-blog.mjs` もこの形式で出力する。
- **記事の本文を更新したら、次の 3 箇所の日付を同時に上げる**（3 つは常に一致させる）：
  1. 記事の JSON-LD `dateModified`
  2. 記事ヘッダーの「更新」日付（`<time datetime>` と表示の両方）
  3. `sitemap.xml` の該当 URL の `lastmod`

  **フッター・ナビ・連絡先メール・関連リンクなど共通パーツだけの変更では日付を上げない**（中身が変わっていないのに更新を主張すると、Google が sitemap の `lastmod` 全体を信用しなくなる。2026-09 に共通パーツ変更で全記事の `lastmod` を上げてしまい、`dateModified` と食い違った）。

## 画像の取り扱い

- HTML から参照しているのは `images/*.webp` のみ（`index.html` / `works.html` の作品画像、`index.html` / `about.html` のヒーロー・プロフィールイラスト）。
- `ogp.png` は OGP / Twitter Card 用に残す（PNG 必須のクライアントが存在するため）。
- 新規画像は WebP に変換し、`loading="lazy"` `decoding="async"` を付ける。
- ファビコンは各ページとも data-URI の SVG（外部ファイル不要）。

## SEO / sitemap

- `sitemap.xml` / `robots.txt` はリポジトリルートに配置。新規ページ追加・削除時は `sitemap.xml` の `<urlset>` も更新する。ベース URL は `https://linplan.jp/`。
- 全 20 ページの `<head>`（`<title>` 直後）に **OGP / Twitter Card / canonical** メタを設置済み。`og:image` / `twitter:image` は `https://linplan.jp/images/ogp.png`（絶対 URL）、`og:url` / canonical はページごとの絶対 URL。**新規ページ追加時は同じ一式を入れる**（`og:title` / `og:description` / URL をそのページ用に差し替える）。
- JSON-LD 構造化データは**主要ページに設置済み**：`index.html`（`ProfessionalService`＋`Person`。`sameAs` に Instagram と GBP（`https://www.google.com/maps?cid=6084748009252929878`））／ `about.html`（`AboutPage`＋`Person`）／ `services.html`（`Service`×3）／ `contact.html`（`ContactPage`）／ `faq.html`（`FAQPage`＝ページ上の全 FAQ と同期）／ `pricing.html`（`Service`＋`Offer`×9（月額4・買い切り3・買い切りの保守2）＝表示中の料金と同期。料金を変えたら必ず直す）／ `blog/index.html`（`Blog`＋`BreadcrumbList`。`blogPost` は一覧の全記事）／ works・pricing・aeo-geo・about・services・contact・faq（`BreadcrumbList`）／ ブログ記事（`Article`、FAQ を含む記事は `FAQPage` も）。**構造化データは該当ページの表示コンテンツと必ず同期させる**（FAQ を増減したら `faq.html` の JSON-LD も更新する）。
- `<title>` は **全角 30〜32 文字以内**に収める（Google の検索結果でそれ以上は「…」で切られる）。サフィックスの `｜ Linplan` が 9 文字ぶんを占めるので、本文側は 20 文字強が上限。`og:title` と JSON-LD の `headline` は SERP で切られないので、`<h1>` と同じフル表記のままでよい（`<title>` だけ短くする）。

### GSC「ページにリダイレクトがあります」について（正常・対応不要）

Search Console のインデックス未登録レポートに出る「ページにリダイレクトがあります」は、以下の **意図した 301 が検出されているだけ**なので**直してはいけない**（消すと正規化が壊れる）：

| 検出される URL | 挙動 |
|---|---|
| `http://linplan.jp/*` | → 301 → `https://linplan.jp/*`（HTTPS 強制） |
| `http(s)://www.linplan.jp/*` | → 301 → `https://linplan.jp/*`（www 統一） |
| `https://chihirotsuboyama.github.io/linplan/*` | → 301 → `https://linplan.jp/*`（`CNAME` 設定時に GitHub Pages が自動付与。無効化不可） |
| `https://linplan.jp/blog`・`/area`（末尾スラッシュなし） | → 301 → `/blog/`・`/area/` |

**本当に直すべきなのは「sitemap.xml に載せた URL 自体がリダイレクトする」場合だけ**。検証コマンド（全件 `200` で空出力なら正常）：

```
$sm=[xml](curl.exe -s https://linplan.jp/sitemap.xml); foreach($u in $sm.urlset.url.loc){$c=curl.exe -s -o NUL -w "%{http_code}" $u; if($c -ne '200'){"NG $c $u"}}
```
