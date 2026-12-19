# coten-atlas

コテンラジオ（COTEN RADIO）の各シリーズが「いつ・どこの話か」を、世界地図と時系列の上へ置いて一望する Web アプリです。

<https://ta-tabox.github.io/coten-atlas/> で公開しています。

<!-- スクリーンショットと操作の動画の置き場 -->

開発中で、どの順で何を作るかは [ROADMAP.md](docs/ROADMAP.md)、いま何に着手しているかは GitHub Issues にあります。

## できること

- **地図**: 各シリーズの舞台を代表する地点（代表点）を、世界地図の上に円で描きます
  円を押すと、そのシリーズを選択して詳細カードを開きます
- **era スライダー**: 画面の下で、時代区分を等幅に並べたスライダーを動かして時代を選びます
  選んだ位置の前後の年の範囲（カレントウィンドウ）を、文字とスライダーの上の帯で示します
  地図に描くのはカレントウィンドウと重なるシリーズだけで、重なりが大きいほど円を濃くします
- **一覧パネル**: 地図に出ているシリーズと、位置なしのシリーズを別々の区画に並べます
  位置なしのシリーズは、お金の歴史のように舞台を 1 点に置くと誤りになるシリーズで、地図には描きません
  パネルで選ぶと地図が代表点へ移動し、地図で選ぶとパネルの行が選択中の表示に変わります
- **詳細カード**: 選択中のシリーズの名前・年代・エピソード一覧を表示します
  各エピソードから Spotify と Apple Podcasts のページへ、カードから YouTube の公式チャンネルへ移動できます
- **このサイトについて（`/about`）**: 出典表記とライセンスの全文を載せます

## 設計判断

各項は、いまの形と、理由を持つ ADR へのリンクを並べます。
リンク先の ADR では、採らなかった案と、決定が覆る条件も読めます。

### シリーズと地図の点を分け、位置を段階に分けて持つ

`series.json` は geometry を持たず、地図の点は `loci.geojson` が持ち、点の側が `seriesId` でシリーズを指します。
いまの段階では、各シリーズが代表点を 1 つ持つか `anchor` に `"unlocated"` を置いて位置なしを宣言し、版図や経路の図形は持ちません。
時代を跨ぐ概念史のシリーズは、`timeRange` に年を書かず `"untimed"` を置いて時期なしを宣言します。

理由は [ADR-20260902-two-phase-location（位置情報の二段階）](docs/adr/20260902-two-phase-location.md)・[ADR-20261113-locus-display-name（シリーズと事物の分離、事物の表示名）](docs/adr/20261113-locus-display-name.md)・[ADR-20260910-untimed-concept-series（時期なしの概念史シリーズ）](docs/adr/20260910-untimed-concept-series.md) が持ちます。

### 歴史の裏どりをコードのレビューと分け、典拠をファイルに残す

`catalog/` の年代と座標は、PR か issue に `@historian` とコメントすると、Web 検索を許した GitHub Actions のワークフローが典拠の URL を添えて裏どりします。
採った値の典拠は、シリーズごとに `docs/sources/<シリーズ id>.md` へ置きます。

理由は [ADR-20260909-history-review-lane（歴史の裏どりのワークフロー）](docs/adr/20260909-history-review-lane.md) と [ADR-20260910-sources-layer（典拠の置き場）](docs/adr/20260910-sources-layer.md) が持ちます。

### RSS から同期する層と、人間がキュレーションする層を分ける

エピソード（`catalog/episodes.json`）は `pnpm sync` が公式 RSS から毎回組み直し、手で編集しません。
シリーズの属性と地図の点（`catalog/series.json`・`catalog/loci.geojson`）は人間が書き、エピソードとは `seriesId` で結びます。

理由は [ADR-20260904-two-layer-data-without-inbox（データの二層分離）](docs/adr/20260904-two-layer-data-without-inbox.md) が持ちます。

### エピソードを割り当てる season を、題名の先頭から決める

同期は、エピソードを割り当てる season を、訂正表・題名の先頭の `【NN-M】`・`itunes:season` の順に最初に決まったものから取ります。
フィードの `itunes:season` だけでは正しいシリーズへ割り当たらない回があるので、題名の番号と訂正表（`catalog/season-corrections.json`）で補います。

理由は [ADR-20260915-season-assignment-precedence（割当に使う season の優先順位）](docs/adr/20260915-season-assignment-precedence.md) が持ちます。

### サーバと DB を持たずに配信する

Next.js を static export し、GitHub Pages から静的ファイルだけを配信します。
シリーズと地図の点はビルド時に `catalog/` から読み、エピソード一覧だけをブラウザが同じサイトの JSON から取得します。

理由は [ADR-20260714-nextjs-static-export（static export）](docs/adr/20260714-nextjs-static-export.md) と [ADR-20260823-github-pages（GitHub Pages での配信）](docs/adr/20260823-github-pages.md) が持ちます。

### データの編集を手元の管理画面に限り、公開サイトに載せない

管理画面は公開サイトと同じ Next.js のアプリに、開発サーバでだけ読む拡張子（`page.dev.tsx`）で置き、地図の点をドラッグした座標を `catalog/loci.geojson` へ書きます。
公開サイトは編集の手段・認証・DB を持たず、スモークが成果物に管理画面のファイルが無いことを確かめます。

理由は [ADR-20260902-local-only-admin（手元でだけ動く管理画面）](docs/adr/20260902-local-only-admin.md) と [ADR-20261009-dev-only-page-extensions（開発サーバでだけ読むページの拡張子）](docs/adr/20261009-dev-only-page-extensions.md) が持ちます。

### 時代の近さを、地図の点の濃さで見せる

era スライダーは年でなく時代区分を等幅に並べた数直線の上を動き、選んだ位置の前後に時代区分の半分の幅のカレントウィンドウを取ります。
各点はカレントウィンドウとの重なりが大きいほど濃く描き、濃さの計算は MapLibre の式でなく TypeScript の側が持ち、カレントウィンドウと重ならない点は地図に描きません。

理由は [ADR-20260907-era-space-window（カレントウィンドウの幅と右端の年）](docs/adr/20260907-era-space-window.md) と [ADR-20260911-era-fade-computed-in-typescript（点の濃さの渡し方）](docs/adr/20260911-era-fade-computed-in-typescript.md) が持ちます。

## 検証と開発の進め方

判定は `web/` で打つ `pnpm check` の一本で、手元と CI（`.github/workflows/check.yml`）が同じものを回します。
`pnpm check` は `tsc`・Biome・Vitest・`next build`・Playwright のスモークを安い順に回し、スモークは外部への通信を遮断して配信物が自足しているかを見ます。
Vitest は、`catalog/` の現物がスキーマとファイルをまたぐ参照の整合に合うかも検査します。
main への push で `.github/workflows/deploy.yml` が GitHub Pages へ配信し、配信の直後に公開ページの `src`・`href` へ到達できるかを確かめます。

各段が何を見るかと、打ち方は [HARNESS.md](docs/HARNESS.md) が持ちます。

開発は Claude Code を使って進めます。
作業単位は GitHub Issues、決定は `docs/adr/` が持ちます。

| 置き場                                        | 持つもの                                                          |
| --------------------------------------------- | ----------------------------------------------------------------- |
| [CLAUDE.md](CLAUDE.md)                        | セッションの入口（git の運用・文書の層）                          |
| [.claude/rules/](.claude/rules/)              | コード・文章・UI の規約                                           |
| [.claude/skills/](.claude/skills/)            | 判断の例と、シリーズの値を決める手順                              |
| [.claude/hooks/](.claude/hooks/)              | force push と戻せない `gh api` の書き込みを人間の確認へ回すフック |
| `.github/workflows/claude-code-review.yml`    | PR を開いたときの自動レビュー（正しさと規約の二観点）             |
| `.github/workflows/claude.yml`                | コメントで `@claude` と名指したときの再レビュー                   |
| `.github/workflows/claude-history-review.yml` | コメントで `@historian` と名指したときの歴史の裏どり              |
| `scripts/lint-vocabulary.sh`                  | コミット本文と PR 本文の禁止語の報告                              |

### 管理画面でデータを編集する

管理画面は手元の `next dev` でだけ立ち、`web/` で `pnpm dev` を打った後に `http://localhost:3000/coten-atlas/admin` で開きます。
シリーズを選んで地図の代表点をドラッグすると、座標が `catalog/loci.geojson` へ保存されます。
保存はファイルを書き換えるだけなので、`git diff catalog/` で差分を確かめてからコミットし、座標を直したシリーズは典拠のファイル（`docs/sources/<シリーズ id>.md`）の「代表点」節も直します。

## 技術スタック

Next.js (App Router) + TypeScript を static export します。
地図は MapLibre GL JS、ベースマップは OpenFreeMap positron です。
スタイルは Tailwind v4 です。
ツールチェーンは mise + pnpm + Biome、テストは Vitest と Playwright です。

確定事項の一覧とそれぞれの根拠は [ARCHITECTURE.md](docs/ARCHITECTURE.md) の「技術スタック（確定事項）」にあります。

## 文書

ルートの `ls` が見せるのは `docs/` までなので、README がその索引を兼ねます。
各文書の中身はここへ複製しません。

- [ARCHITECTURE.md](docs/ARCHITECTURE.md) — いまの形（技術スタック・データモデル・ディレクトリ構造）を持ちます
- [ROADMAP.md](docs/ROADMAP.md) — 作る順序と、その理由と、完了条件の閾値を持ちます
- [HARNESS.md](docs/HARNESS.md) — 何をもって「動いた」と言うかと、開発の入口（`pnpm check` の打ち方）を持ちます
- [.claude/rules/](.claude/rules/) — コードと文章と UI の書き方（Claude Code が読み込む規範）を持ちます
  判断に迷う具体例は skill `coding-standards` が持ちます
- [docs/adr/](docs/adr/) — なぜそう決めたかを、1決定1レコードで追記のみで持ちます

## 出典と引用の範囲

番組公式とは関係のない、非公式のファンサイトです。
番組そのものの権利は制作元の COTEN に帰属します。
地図と時代区分の上への整理はこのプロジェクトが独自に行ったもので、番組の見解ではありません。

載せるのはシリーズ名とエピソードタイトルだけで、番組の説明文・ロゴ・カバーアート・出演者画像は使いません（理由は [ADR-20261112-quote-titles-only-without-summary（引用は題号に限る）](docs/adr/20261112-quote-titles-only-without-summary.md)）。

番組公式: <https://coten.co.jp/services/cotenradio/>

## ライセンス

コードは MIT ライセンスです（[LICENSE](LICENSE)）。

`catalog/` のキュレーション層（`series.json`・`loci.geojson`・`eras.json`）は CC BY 4.0 で、再利用には帰属表示が必要です。
同じ `catalog/` でも `episodes.json` は番組の RSS 由来なので、このリポジトリのライセンスは及びません。

シリーズ名・エピソードタイトル・配信リンクも同じく範囲外で、権利は上の「出典と引用の範囲」のとおり制作元に帰属します。

ライセンスをこの範囲に分ける理由は [ADR-20260827-license（ライセンスの範囲）](docs/adr/20260827-license.md) にあります。
