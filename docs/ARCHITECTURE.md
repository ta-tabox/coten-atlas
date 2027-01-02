# ARCHITECTURE — coten-atlas の現況

このプロジェクトが**いまどうなっているか**を書く。

- **なぜ**は `VISION.md`
- **なぜそう決めたか**は `docs/adr/`
- **検証**は `HARNESS.md`

この文書は理由を持たない。検査は「**過去形の文が無いか**」——過去形が出たら、
それは `docs/adr/` へ置くべき経緯が混ざり込んでいる。

## 1. 技術スタック（確定事項）

結論だけを置く。理由は ADR を開く。

| 項目            | 確定                                                                                                                                                                  | 理由                                                                                                                                                                                                                                                                                        |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| スタック        | Next.js (App Router) + TypeScript、static export（`output: 'export'`）                                                                                                | [ADR-20260714-nextjs-static-export（static export）](adr/20260714-nextjs-static-export.md)                                                                                                                                                                                                  |
| スタイル        | Tailwind v4（`*.module.css` は持たない）                                                                                                                              | [ADR-20260831-tailwind-v4（Tailwind v4）](adr/20260831-tailwind-v4.md)                                                                                                                                                                                                                      |
| CSS の置き場    | トークンと共有の `@utility` は `globals.css`、一つの部品だけが使う規則は部品の隣の CSS（`globals.css` が `@import` する）                                             | [ADR-20261225-css-beside-component（CSS の置き場）](adr/20261225-css-beside-component.md)                                                                                                                                                                                                   |
| 地図の DOM 境界 | overlay は React + Tailwind。MapLibre 由来の DOM は canvas コンテナと attribution だけ                                                                                | [ADR-20260831-map-dom-boundary（地図の DOM の境界）](adr/20260831-map-dom-boundary.md)                                                                                                                                                                                                      |
| 地図            | MapLibre GL JS（+ react-map-gl の maplibre エントリ）                                                                                                                 | [ADR-20260714-maplibre（地図ライブラリの選択）](adr/20260714-maplibre.md)                                                                                                                                                                                                                   |
| ベースマップ    | OpenFreeMap positron（代替は Carto Positron）                                                                                                                         | [ADR-20260823-openfreemap-positron（ベースマップの選択）](adr/20260823-openfreemap-positron.md)                                                                                                                                                                                             |
| データ          | エピソード = RSS 自動 / シリーズ = 人間キュレーション の二層                                                                                                          | [ADR-20260904-two-layer-data-without-inbox（データの二層分離）](adr/20260904-two-layer-data-without-inbox.md)                                                                                                                                                                               |
| 位置情報        | 二段階。第一段階は代表点 1 つか位置なしで、Point 以外の図形を持たない。第二段階で精緻な図形を足す。代表点は第二段階でも独立に持ち、どちらを描くかは利用者が切り替える | [ADR-20260902-two-phase-location（位置情報の二段階）](adr/20260902-two-phase-location.md)                                                                                                                                                                                                   |
| シリーズと事物  | 1 対多。`series.json`（属性）と `loci.geojson`（事物）に分け、シリーズは代表点の参照か位置なしの印を持つ                                                              | [ADR-20261113-locus-display-name（シリーズと事物を分け、事物は表示用の地名を持つ）](adr/20261113-locus-display-name.md)                                                                                                                                                                     |
| 管理画面        | 手元でだけ動き、`catalog/` のファイルへ書く。公開サイトの成果物に含まれない                                                                                           | [ADR-20260902-local-only-admin（手元でだけ動く管理画面）](adr/20260902-local-only-admin.md)                                                                                                                                                                                                 |
| 配信リンク      | 回ごとは Spotify と Apple Podcasts、YouTube は公式チャンネルへのリンク 1 つ（RSS の `<link>` は使わない）                                                             | [ADR-20261109-episode-links-and-youtube-channel（配信リンクと YouTube のチャンネル）](adr/20261109-episode-links-and-youtube-channel.md)                                                                                                                                                    |
| デプロイ        | GitHub Pages（`https://ta-tabox.github.io/coten-atlas/`、`basePath` = `/coten-atlas`）                                                                                | [ADR-20260823-github-pages（GitHub Pages での配信）](adr/20260823-github-pages.md)                                                                                                                                                                                                          |
| 検証環境        | `develop` と `hotfix/*` を配信する GitHub Pages（`https://ta-tabox.github.io/coten-atlas-staging/`、`basePath` = `/coten-atlas-staging`）                             | [ADR-20261215-staging-pages-repository（検証環境）](adr/20261215-staging-pages-repository.md)・[ADR-20261215-develop-main-branches（develop と main）](adr/20261215-develop-main-branches.md)                                                                                               |
| 引用の範囲      | シリーズ名とエピソードタイトルのみ                                                                                                                                    | [ADR-20261226-quote-titles-only-from-show（引用は題号に限る）](adr/20261226-quote-titles-only-from-show.md)                                                                                                                                                                                 |
| 判定の口        | `pnpm check` の一本                                                                                                                                                   | [ADR-20261222-pnpm-check-parallel-ci（判定の口と、段を回す時点）](adr/20261222-pnpm-check-parallel-ci.md)                                                                                                                                                                                   |
| ツールチェーン  | mise + pnpm + Biome                                                                                                                                                   | ADR を持たない。このリポジトリの外で決めた既定をそのまま踏襲する。`mise.toml` は `[tools]` のみでランタイム版管理に徹する                                                                                                                                                                   |
| テスト          | Vitest（+ React Testing Library）／ ブラウザを立てる層は Playwright                                                                                                   | 単体側は ADR を持たない。踏襲元の既定が JS のテストランナーを固定していない。Vite 系の事実上の既定で Biome と衝突せず、静的サイトに追加ランタイムを持ち込まない。ブラウザ側を分ける理由は [ADR-20260829-playwright-runner（ブラウザを立てる検証の担当）](adr/20260829-playwright-runner.md) |
| エピソード取得  | RSS を正とする自動同期（ビルド前スクリプト）                                                                                                                          | ADR を持たない。手順は §5 が持つ。今後の追加に耐えるため                                                                                                                                                                                                                                    |

## 2. システム全体像

```
公式 RSS ──(pnpm sync: ビルド前)──> catalog/episodes.json ─┐
                                                           │
手元の管理画面 ──(保存 = ファイル書き込み)──┐               │
                                            v               │
catalog/series.json  （シリーズの属性。人間キュレーション）─┤
catalog/loci.geojson （事物 = 代表点。同上）────────────────┤
catalog/eras.json    （時代区分）───────────────────────────┤
                                                           v
                                          Next.js static export (next build)
                                                           │
                                                           v
                              GitHub Pages の静的ファイル一式
                                                           │
                                                           v
                          ブラウザ: MapLibre がシリーズを描き、era スライダーが opacity を動かす
```

実行時に RSS を取得しない。RSS の取得は常にビルド前のデータ更新として走る。
管理画面は手元でだけ立ち、公開サイトの成果物には含まれない。

## 3. データモデル

### 二層構造

```
catalog/
├── episodes.json        # 自動層。RSS から同期。手で編集しない
├── series.json          # 手動層。シリーズ=キュレーション対象の正。geometry を持たない
├── loci.geojson         # 手動層。事物（シリーズが地図の上に持つもの）。地図の source の元
├── season-corrections.json # 手動層。割当に使う season を回ごとに guid で訂正する表
└── eras.json            # 時代区分（下記「時系列（era）モデル」）
```

シリーズと事物は 1 対多で、多の側（事物）が `seriesId` で一の側を指す。
位置情報は二段階で持つ。
第一段階では、シリーズが代表点 1 つか位置なしのどちらかを持ち、事物の geometry は Point だけである。
第二段階で事物に年範囲と精緻な図形を足す。

**episodes.json**（RSS 由来、guid キー）:

```jsonc
{
  "syncedAt": "2026-08-23T00:00:00Z",
  "episodes": [
    {
      // RSS の guid。差分同期のキー。UUID のほかに、先頭に空白の付いた URL の回があるので trim して持つ
      "guid": "4d80b4a3-deee-41f3-8045-d06ade19132f",
      // フィードの文字列をそのまま持つ。シリーズ名をここから抽出しない（表記が揺れている）
      "title": "【66-10】五賢帝時代はじまる！…【COTEN RADIO 帝政ローマ編10】",
      "pubDate": "2026-08-19T21:00:00Z", // ISO 8601。RFC 822（フィードは全件 GMT）からの正規化は同期側
      "season": 66, // 割当に使った season（§5 の手順 2）。決まらない回（番外編・特別編・告知と、season の無いシリーズの回）は null
      "seriesId": "teisei-roma", // season・guid・題名の末尾のシリーズ名のどれかから割当。未割当なら null
      // 基盤ごとの回の URL。同期は前回の同じ guid の回から引き継ぎ、Apple Podcasts と Spotify の分は API から取り直す。フィードからは作らない。空の基盤は、詳細カードがその回のボタンを押せない形で描く
      "links": {
        "apple-podcasts": "https://podcasts.apple.com/jp/podcast/id1450522865?i=…",
        "spotify": "https://open.spotify.com/episode/…"
      }
    }
  ]
}
```

**series.json**（シリーズの属性。`eras.json` と同じ素の配列で、GeoJSON ではない）:

```jsonc
[
  {
    "id": "sparta",
    "title": "スパルタ",
    "anchor": "sparta-city", // 代表点の事物 id（loci.geojson の properties.id）
    "timeRange": { "start": -900, "end": -200 }, // 両端を含む閉区間。負値 = BC
    "region": "ヨーロッパ",
    "season": 2, // 割当キー。itunes:season の値
    // フィードに season が無いシリーズは、"season" の欄を持たず、次の欄のどちらかを割当キーに持つ
    // "feedSeriesName": "ピーター・ティール" … 題名が【COTEN RADIO ピーター・ティール編1】で終わる回を割り当てる
    // "episodeGuids": ["a809ba32-…", "47b514e1-…"] … 並べた guid の回を割り当てる。題名の末尾にシリーズ名が無く、配信が終わったシリーズに使う
    "links": {}, // シリーズ単位の配信ページは存在しないので、何を指すかは未決定
    "tags": ["集団", "戦争"]
  },
  {
    "id": "roshi-soshi",
    "title": "老子・荘子",
    "anchor": "ku",
    "anchorNote": "伝承地", // 任意。詳細の地名に括弧で添える。位置なしのシリーズには置けない
    "timeRange": { "start": -571, "end": -286 },
    // 任意。詳細の年代の直後のボタンを押すと開く文
    "timeRangeNote": {
      "kind": "uncertain", // 年が不確か = "uncertain"（「諸説あり」と ⓘ を出す）、年の採り方の説明 = "basis"（ⓘ だけを出す）
      "text": "老子は実在に定説がなく、…"
    },
    "region": "中国",
    "season": 55,
    "links": {},
    "tags": ["人物", "思想"]
  },
  {
    "id": "chinggis-khan",
    "title": "チンギス・カン",
    "anchor": "avraga",
    "timeRange": { "start": 1162, "end": 1227 },
    "approximateYears": ["start"], // 任意。詳細の年に「頃」を付ける端で、"start" と "end" の片方か両方
    "region": "中央ユーラシア",
    "season": 17,
    "links": {},
    "tags": ["人物", "帝国", "戦争", "遠征"]
  },
  {
    "id": "sekai-sandai-shukyo",
    "title": "世界三大宗教",
    "anchor": "unlocated", // 位置なし。JSON に定数は無いので文字列をそのまま書き、コードは ANCHOR_UNLOCATED の名で読む。地図に出ず、横断テーマのモードの一覧に出る（§4）
    "timeRange": "untimed", // 時期なし。コードは TIME_RANGE_UNTIMED の名で読む。置けるのは横断テーマのシリーズに限る
    "region": "地域なし",
    "season": 7,
    "links": {},
    "tags": ["宗教", "概念史"]
  }
  // 以下、1 シリーズ = 1 要素が並ぶ
]
```

**loci.geojson**（事物。GeoJSON FeatureCollection で、地図の source の元。渡す形はビルド時に `timeRange` を年へ解決して properties へ写して組む）:

```jsonc
{
  "type": "FeatureCollection",
  "features": [
    {
      "type": "Feature",
      "geometry": { "type": "Point", "coordinates": [22.43, 37.07] }, // 第一段階は Point だけ
      "properties": {
        "id": "sparta-city", // 鍵。属性は series.json が持つ
        "seriesId": "sparta", // シリーズへの参照。1 対多はこの欄が担う
        "timeRange": "series", // 「シリーズの timeRange と同じ」の意（コードでは TIME_RANGE_OF_SERIES）。代表点は必ずこれで、第二段階の事物は年の閉区間を書く
        "name": "スパルタ" // 画面に出す日本語の地名。id と同じ地点・同じ時代の名
      }
    }
    // 位置なしのシリーズはここに現れない
  ]
}
```

**season-corrections.json**（割当に使う season を回ごとに訂正する表。人間が書き、訂正する回が無ければ空の配列 `[]`）:

```jsonc
[
  {
    "guid": "de11d2d5-62dc-4c83-923b-419b71c94193", // 訂正する回の RSS の guid。前後に空白を付けない
    "season": 40, // 割当に使う season。正の整数か、どのシリーズにも割り当てないことを表す null
    "reason": "題名の【40-6】どおりサラディンと十字軍の回で、フィードの itunes:season 37（障害の歴史）が誤っている" // なぜ訂正するかの 1 文
  }
  // 以下、訂正する 1 回 = 1 要素が並ぶ。同じ guid の行を二つ書かない
]
```

`season` と `title` の対応は**フィードが正**である。
`series.json` の例の `2` はスパルタ、`7` は世界三大宗教の、フィードでの `itunes:season` の値である。

- **1 シリーズ = `season` の 1 値**
  複数の season を 1 件へ束ねず、フィードで番外編を除く回が持つ season の値を、`COTEN RADIOショート` の回も含めてすべて `series.json` に載せる
- エピソードの `season` は、割当に使った season を持ち、season が決まらない回は null にする
  どの欄で割り当てるかは「エピソードをシリーズへ割り当てる欄の選び方」の表が持つ
- `id` はシリーズ名のローマ字を kebab-case にした手書きの値で、フィードから機械で決まる値ではない
  同じ値を二つのシリーズが要求したら、どちらかを変える
  重複はスキーマが落とし、変えた後に残る古い参照（エピソードの `seriesId`・事物の `seriesId`）は `references.ts` が落とすので、黙って壊れることは無い
- シリーズと事物の紐づけは事物側の `seriesId` が担う（多の側が一の側を指す）
  `anchor` は紐づけではなく、そのシリーズの事物のうちどれが代表点かを示す印である
- `anchor` は代表点の事物 id か、位置なしを表す `"unlocated"` のどちらかで、null を使わない
  null は「まだ置いていない」と「置かないと決めた」を語らない
  `anchor` が指す事物は実在し、その `seriesId` がそのシリーズを指さなければならない
  位置なしのシリーズは事物を 1 件も持たない
  どちらも `references.ts` が見る
  代表点の geometry が Point であることは、第一段階では `loci.geojson` のスキーマが Point しか通さないので `references.ts` の側では見ない
  位置なしは段階を問わず代表点を持たない
- 横断テーマは、種別が `概念史` だけで位置なしのシリーズを指す（`web/src/lib/schema/series.ts` の `isCrossTheme`）
  一覧の「横断テーマ」のタブは種別を見ず、位置なしのシリーズを全部並べる
- 事物の `id` は事物間で一意
  `"unlocated"` は位置なしの印に使うので、事物の `id` には使えない
- 事物の `timeRange` は年の閉区間か、シリーズの `timeRange` と同じことを表す `"series"` のどちらか
  代表点の `timeRange` は `"series"` でなければならない
  代表点はシリーズ全体を代表するので、年を写して二重に持たない
  年を書いた事物はそのシリーズの `timeRange` に収まっていなければならない（`references.ts`）
  era スライダーが読むのは事物の `timeRange` で、`"series"` は地図へ渡す形を組むときにシリーズの値へ置き換える
- 主題が現在まで続くシリーズの `timeRange` は、始まりの年と `"end": "present"` の組で書く（理由は [ADR-20261231-series-open-end（現在まで続くシリーズの `end`）](adr/20261231-series-open-end.md)）
  ファイルを読んでスキーマに通すときに今の年へ置き換えるので、年の比較はどのシリーズも年どうしで行い、文字にするときだけ終わりを「現在」と書く
- シリーズの `timeRange` は年の閉区間か、始まりの年と `"end": "present"` の組か、時期を持たないことを表す `"untimed"` のどれか（理由は [ADR-20260910-untimed-concept-series（時期なしの概念史のシリーズ）](adr/20260910-untimed-concept-series.md)）
  `"untimed"` を置けるのは横断テーマに限る
  そのうち主題が終わっていて両端を史実の年で言えるシリーズは、`"untimed"` でなく年を書く
  位置なしのシリーズは事物を持たないので、事物の `"series"` が `"untimed"` へ解決されることは無い
- 年代の確かさと採り方、代表点の確かさは、`timeRangeNote`・`approximateYears`・`anchorNote` の三つの任意の欄が利用者に伝える（注釈を公開する理由は [ADR-20261226-publish-own-curation（独自に決めた情報の公開）](adr/20261226-publish-own-curation.md)）
  読むのは詳細カードと詳細のシートだけで、地図・一覧・年表・ツールチップは `timeRange` の年をそのまま出す
  `"untimed"` のシリーズは `timeRangeNote` と `approximateYears` を、位置なしのシリーズは `anchorNote` を持てない（`web/src/lib/schema/series.ts` が検査する）
  どのシリーズに付けるかは skill `series-vocabulary` の手順 5（代表点）と手順 7（`timeRange` を年で書くか時期なしにするか）が持つ
- 代表点に正確さを求めない
  活動の中心地か舞台の代表地点を 1 点置く
  代表点を 1 つ置くと嘘になるシリーズ（お金の歴史のように、同じ仕組みが各地で独立に立ち上がるもの）は位置なしにする
- `links` は配信基盤を鍵、ページの URL を値にしたオブジェクトで、シリーズもエピソードも同じ形
  URL を持たない基盤は鍵ごと持たない
  エピソード側は各基盤から取得した回の URL を入れ、同期は前回の `episodes.json` の同じ guid の回から引き継ぐ
  配信側にシリーズ単位のページが無いので、**シリーズ側が何を指すかは未決定**である
- 地図に出すか一覧にだけ出すかは `anchor` だけで決まり、シリーズは描き分けの欄を持たない
  代表点が主題の中心の場所でなく代わりに置いた点（生地など）でも、地図は他のシリーズと同じ規則で描く
  代わりの点であることと選んだ理由は、`docs/sources/<シリーズ id>.md` の「代表点」節が持つ（描き分けない理由は [ADR-20260911-drop-series-kind（`kind` の廃止）](adr/20260911-drop-series-kind.md)）
- `tags` は関連シリーズ行と tag 絞り込みが判定に使い、`region` は詳細カードが地域として表示する
- `region` は陸地を重ならないように割った区画と `地域なし` で、区画を一つ選ぶと嘘になるシリーズが `地域なし` を書く（閉じた集合にする理由は [ADR-20261126-series-vocabulary-region-as-label（`region` を地域の表示とした語彙）](adr/20261126-series-vocabulary-region-as-label.md)）
  区画の境目の決め方は skill `series-vocabulary` の手順 6 が持つ
  値を足すときは、`web/src/lib/schema/series.ts` の `SERIES_REGIONS` と同じ skill の一覧を両方書き換え、足す理由を新しい ADR に書く
  `tags` は種別（`人物` / `集団` / `出来事` / `概念史` の閉じた集合から最低 1 つ）と主題（`web/src/lib/schema/series.ts` の `SERIES_TOPIC_TAGS` の閉じた集合から 0 個以上）を合わせて 4 個以内で、`eras.json` の区分と同じ粒度の時代名と地域名を入れない
  `幕末` や `三国志` のように era より細かい時代の名は主題として入れてよい
- `region` が `SERIES_REGIONS` の値であること・種別が最低 1 つ在ること・主題が `SERIES_TOPIC_TAGS` の語であること・`tags` の上限・era 級の時代名の禁止・`title` が `ショート` と `ジンブンガク` で始まらないこと・`"untimed"` を置いたシリーズが横断テーマであることは、`web/src/lib/schema/series.ts` が検査する
  外の知識が要る判定（区画を一つ選ぶと嘘になるか、`id` の表記が読みどおりか）は検査に入らない
- スキーマの現物は `web/src/lib/schema/` の zod が持つ
  この節と食い違ったらスキーマが正で、`pnpm test`（`web/tests/catalog.test.ts`）が `catalog/` 全体をそれに掛ける
  ファイル単体の検査に加えて、ファイルをまたぐ整合——`episodes.json` の `seriesId` が実在する id と season を指すか、`series.json` の `anchor` が実在する事物を指すか、事物の `seriesId` が実在するシリーズを指すか、`timeRange` が `eras.json` の era 空間に収まるか（`"untimed"` のシリーズを除く）——も同じテストが見る（`web/src/lib/schema/references.ts`）
- 人物伝（吉田松陰など）は活動の中心地を代表点、生涯年代を `timeRange` とする

### エピソードをシリーズへ割り当てる欄の選び方

シリーズを載せるときは `series.json` に割当の欄を一つ書き、エピソードごとの例外だけを `season-corrections.json` に書く。

| 場合                                                                                       | 書くファイル              | 書く欄           | 例                             |
| ------------------------------------------------------------------------------------------ | ------------------------- | ---------------- | ------------------------------ |
| シリーズのエピソードに番号がある                                                           | `series.json`             | `season`         | スパルタ                       |
| 番号が無く、どのエピソードの題名も末尾が `【COTEN RADIO <名前>編<回>】`                    | `series.json`             | `feedSeriesName` | ピーター・ティール             |
| 番号が無く、題名の末尾に `<名前>` の無いエピソードがあり、配信が終わっている               | `series.json`             | `episodeGuids`   | ウクライナとロシア・財閥の歴史 |
| 番号のあるシリーズのエピソードのうち、番号の誤り・欠落・食い違いを人間が確かめたエピソード | `season-corrections.json` | 正しい `season`  | サラディンと十字軍の 40-6      |
| 番号かシリーズ名が当たるエピソードを、どのシリーズにも入れない                             | `season-corrections.json` | `"season": null` | なし                           |
| 題名が `【番外編＃` で始まる                                                               | 書かない                  | なし             | 番外編                         |

- 番号は、題名の先頭の `【NN-M】` の `NN` か、フィードの `itunes:season` を指す
- シリーズは `season`・`feedSeriesName`・`episodeGuids` のどれか一つだけを持つ
- 一つのエピソードに複数が当たるときは、番外編の除外・`season-corrections.json`・`【NN-M】` の `NN`・`itunes:season`・`episodeGuids`・`feedSeriesName` の順に、最初に当たったものを使う
- 次の 2 つの場合は、使う欄がまだ無い
  番号が無く題名の末尾に `<名前>` も無いまま配信が続くシリーズと、番号の付いたエピソードを番号の無いシリーズへ入れる場合である
- 順序の理由は [ADR-20261231-series-episode-guids（割り当てるエピソードの guid をシリーズに書く割当）](adr/20261231-series-episode-guids.md) が持つ

### 時系列（era）モデル

スライダーは年を等間隔に刻まない。
`eras.json` が持つ時代区分を**一区間ずつ等幅**に並べた一次元の空間（以下 era 空間）の上を動く。

```jsonc
// catalog/eras.json — 並べた区間が era 空間を等分する
[
  { "id": "prehistory", "label": "先史", "start": -10000, "end": -800 },
  { "id": "ancient", "label": "古代", "start": -800, "end": 550 },
  { "id": "medieval", "label": "中世", "start": 550, "end": 1450 },
  { "id": "earlymodern", "label": "近世", "start": 1450, "end": 1800 },
  { "id": "modern19", "label": "19世紀", "start": 1800, "end": 1900 },
  { "id": "modern20a", "label": "〜WWII", "start": 1900, "end": 1945 },
  { "id": "modern20b", "label": "戦後", "start": 1945, "end": "present" }
]
```

**era 空間の一点から西暦の年へ**——どの区間に居るかで era を選び、その中を `start` から `end` へ線形補間する。
区間の 4 割の位置が指す年は、19 世紀（1800〜1900）なら 1840 年、先史（-10000〜-800）なら -6320 年になる。

区間ごとに年の幅が違うまま等幅で並べるので、**スライダーを同じだけ動かしても進む年数が era ごとに変わる**。
先史は 9200 年幅、19 世紀は 100 年幅なので、この二つの間では 92 倍違う。
これが「イベントが密な近現代ほど細かく刻む」の中身で、年を等間隔に刻んだ場合との差でもある。

- 区間は `start` を含み `end` を含まない半開区間で、境目の年は後ろの era に属する（1450 年は「近世」であって「中世」ではない）
- 隣り合う区間は接していなければならない（前の `end` = 次の `start`）
  隙間があるとそこを指した位置に対応する年が無く、重なりがあると同じ年が二箇所から指される
  検査は `eraListSchema` が持つ
- **終わっていない era の `end` には年を書かず `"present"` を置く**（理由は [ADR-20260829-era-open-end（終わっていない era の `end`）](adr/20260829-era-open-end.md)）
  置けるのは末尾だけで、この区間を補間するときの右端はビルドした時点の年である（ブラウザの時計を読まない理由は [ADR-20260911-present-end-at-build（右端の年の確定）](adr/20260911-present-end-at-build.md)）
- era の刻みはデータが揃ってから密度に合わせて調整する

**年からシリーズの濃さへ**——スライダーが指すのは 1 点だが、シリーズは `timeRange` という幅を持つので、点と幅は直接比べられない。
そこで点の周りに幅を持つ**カレントウィンドウ**（年範囲）を取り、`timeRange` との重なり率（0..1）をイージングに通した値を濃さにする。
シリーズを選んでいる間は、カレントウィンドウを選択中のシリーズの期間に固定する。

- カレントウィンドウの幅は era 空間の 1 区間の半分（`WINDOW_WIDTH_IN_ERAS`）で、窓の両端を年へ変換してから `timeRange` と比べる
  重なり率は重なる年数を窓と `timeRange` のうち短い方の年数で割り、smoothstep に通して濃さにする（理由は [ADR-20260907-era-space-window（カレントウィンドウの幅と右端の年）](adr/20260907-era-space-window.md)）

### 配り方

シリーズと事物はビルド時に取り込み、エピソードは `public/` へ複製して実行時に取ってくる。
初期表示に要るのは地図へ置く点とシリーズの属性だけで、エピソード一覧は詳細カードを開くまで要らないので、初期ロードへ載せる範囲をその二つに限る。

エピソードの件数はシリーズの十倍を超え、増え続ける。
シリーズと事物は初期ロードへ載せても軽く、エピソードは載せると地図が出るまでの待ちがそのぶん伸びる。

- **シリーズと事物は Server Component が `node:fs` で読む**
  static export では `next build` の中でしか走らないので、公開後にファイルを触る口は残らない
- **エピソードは `public/catalog/episodes.json` を fetch する**
  `catalog/` は `web/` の外にあって `public/` へ入らないので、ビルドの前に複製する手順が要る
  worker の複製（`web/package.json` の `sync-map-worker`）と同じ形で `predev` / `prebuild` へ繋ぐ
- 読み込みの経路の禁止則（`catalog/` を `import` で読まない・URL に `BASE_PATH` を付ける・読んだ値をスキーマに通す）の正は `.claude/rules/layers.md`

## 4. UI 構成

- 全画面マップ + 下部に era スライダー
  地図の点は era スライダーの窓との重なりで濃さを段階に分けて描き、代表点を持つシリーズはどれも同じ規則で描く（段階に分ける理由は [ADR-20261203-era-fade-color-tiers（点の濃さの表し方）](adr/20261203-era-fade-color-tiers.md)）
  窓と重ならない事物は地図に描かない
- 左に開閉パネル: 2 つのタブで、カレントウィンドウで地図に出ているシリーズと横断テーマのシリーズのどちらを並べるかを切り替える一覧
  地図に出ているシリーズを選んでいる間は、一覧の代わりに、同じ時代のシリーズの年表を出す
- 位置なしのシリーズ（`anchor` が `ANCHOR_UNLOCATED`）は地図に出ず、一覧の横断テーマのタブにだけ出る
  横断テーマのタブを選んでいる間（横断テーマのモード）は、地図の点を消して地図を淡い層で覆い、地図と era スライダーは操作を受けず、era スライダーの位置にモードの対象外だと知らせる文を置く
- 第二段階のデータが入った後は、代表点と精緻な事物のどちらを描くかを利用者が画面で切り替える
  切り替えを出すかどうかは環境変数が決め、精緻な事物を持たないシリーズは代表点へフォールバックする
  代表点は `series.anchor` の参照で見分けるので、二つの集合は同じ `loci.geojson` から割れる
- スマホの幅（`md` 未満）では、画面の下から引き出す一覧のシートと詳細のシートの 2 枚を置き、選択の有無で入れ替える
  デスクトップの幅の一覧パネルと詳細カードは置かない
  一覧のシートは一覧を切り替えるトグル・era スライダー・タグの絞り込みの区画・一覧を持ち、詳細のシートは詳細だけを持つ
  詳細のシートは、エピソード・関連シリーズ行（「近い主題」）・同じ時代のシリーズの年表（「同じ時代」）をタブで切り替え、デスクトップの幅の詳細カードはエピソードと関連シリーズ行を縦に並べる
  一覧のシートは詳細を出している間も段とスクロールの位置を保ち、詳細を閉じると同じ段で戻る
  横断テーマのモードの間は、一覧のシートに era スライダーを入れず、モードから出ると一覧のシートはモードに入る前の段に戻る
  出典表記は、ⓘ のボタンに隠さず全文を一行で出し、背景を持たない（利用条件で常に見える必要がある）
- オブジェクトクリック → 詳細カード（年代・エピソード一覧・各回の Spotify と Apple Podcasts のボタン・YouTube の公式チャンネルへのリンク・関連シリーズ行）
- 状態管理は React の範囲で持つ
  外部ライブラリを足す前に本当に要るか問う
- 選択中のシリーズと era スライダーの位置は URL のクエリ文字列と揃え、リンクで同じ画面を開ける
  選択の変化はブラウザの履歴に積み、戻る・進むで選択を移す
  クエリ文字列の書式の正は `web/src/lib/map/url-state.ts`
- 地図の DOM の禁止則（MapLibre が出す DOM の範囲と、地図の上に載せる overlay の書き方）の正は `.claude/rules/layers.md`

地図の画面のほかに、出典表記の置き場を二つ持つ。
載せる文言の全文は `web/src/app/about/page.tsx` が持ち、何を載せるかを決めた理由は [ADR-20261226-quote-titles-only-from-show](adr/20261226-quote-titles-only-from-show.md) が持つ。

公開サイトの外に、手元でだけ立つ管理画面を持つ。
シリーズを選んで地図の代表点をドラッグすると、座標が `loci.geojson` へ書かれる。
書く前にスキーマと参照の検査を通し、通らない値は書かない。
管理画面のページと保存の API は `next dev` でだけページとして読む拡張子（`.dev.tsx`・`.dev.ts`）で置き、`next build` の成果物に入らない。
開き方は `HARNESS.md` §7（運用の手順）が持つ。

- **`/about`（このサイトについて）**: static export のページを1枚増やす。出典表記の全文はここに置く
- **ヘッダー**: 地図の画面と `/about` の上端の全幅に常に出し、サイト名と非公式の副題・番組公式と `/about` へのリンクを持つ
  一覧パネルと詳細カードはヘッダーの下から並べる

### シリーズの近接

`CLAUDE.md` の目的にある「どのシリーズと近接するか」は、時代・地理・主題という別々の三つの軸を指す。
軸ごとに扱いを変える。

- **地理の近さは暗黙に満たす**
  地図上の位置がそのまま距離を表すので、専用の UI は同じことを二度言うだけになる
- **時代の近さは era スライダーで暗黙に満たし、選択中のシリーズとの重なりだけを明示する**
  カレントウィンドウに浮かんでいるシリーズは同時代だが、窓の端に薄く残っているだけのものと区別が付かない
- **主題の近さには明示的な UI を置く**
  主題は地図にも era スライダーにも現れないので、置かなければ目的の三つ目が満たされない

明示的に足すのは次の三つで、三つとも選択中のシリーズを起点にする。

- **関連シリーズ行**: 詳細カードの末尾と、スマホの幅の詳細のシートの「近い主題」のタブに、主題のタグを共有するシリーズを数件並べる（判定の理由は [ADR-20261126-related-series-narrow-tags（関連シリーズ行の判定）](adr/20261126-related-series-narrow-tags.md)）
  クリックで選択がそのシリーズへ移る
- **同時代ハイライト**: 選択中は、地図の点を、選択中のシリーズと `timeRange` が重なるシリーズに絞り、era の窓を選択中のシリーズの期間に固定する（理由は [ADR-20261129-contemporary-highlight-by-filtering（同時代ハイライトの絞り込み）](adr/20261129-contemporary-highlight-by-filtering.md)）
  デスクトップの幅の一覧パネルと、スマホの幅の詳細のシートの「同じ時代」のタブに、重なるシリーズを選択中のシリーズの期間に合わせた年表で並べ、重なるシリーズが無ければ前後で最も近いシリーズを出す
- **tag 絞り込み**: 一覧の上の列に、一覧に並ぶシリーズ（カレントウィンドウで地図に出ているシリーズと位置なしのシリーズ）の tags を名前だけで並べ、選んだタグ（複数可）をすべて持つシリーズだけを地図とパネルに残す
  filter state は selection と別の state で、選択中は絞り込みを効かせず、選択を外すと元の絞り込みへ戻る

近接のためにスキーマは増やさない。
判定は既存の properties（`tags` / `timeRange`）だけで行う。
シリーズ間の明示的な関連リンク（`related` のような属性）は、全シリーズへ人手で張る費用が大きいので採らない。

## 5. RSS 同期パイプライン

- feedUrl: `https://anchor.fm/s/8c2088c/podcast/rss`
  Apple Podcasts lookup API `https://itunes.apple.com/lookup?id=1450522865` が返す `feedUrl` の値で、RSS の取得は lookup API を経由せずこの URL を直接叩く
- フィードの形（パーサはこれを前提にしてよい）:
  - `guid` は `isPermaLink="false"` の UUID
    ただし初期の一部の回には `anchor.fm` のエピソード URL が入っており、先頭に空白が付く
    突き合わせのキーにする前に trim する
  - `pubDate` は RFC 822（`Wed, 19 Aug 2026 21:00:00 GMT`）で、全件 GMT 表記
  - `<link>` は Spotify for Creators のエピソードページで、同期は読まない
  - `enclosure` は `anchor.fm` の再生 URL（cloudfront の mp3 を包む）
    音声を再生する画面が無いので episodes.json へは保存しない
  - シリーズ番号は `itunes:season`。番外編・特別編・告知の回はこれを持たない
  - 番外編を除いて `itunes:season` を持つ回の題名は `【NN-M】`（`NN` はシリーズの番号、`M` はシリーズ内の回の番号）で始まる
    `NN` と `itunes:season` が食い違う回と、題名が `【NN-M】` で始まるのに `itunes:season` を持たない回がある
  - シリーズ内の回は `itunes:episode`。消費する画面が無いので episodes.json へは保存しない
- `web/scripts/sync-feed.ts`（`web/package.json` の scripts に `sync` として登録）:
  1. RSS を取得し、guid で episodes.json と差分
  2. フィード全件の season を season-corrections.json・題名の先頭の `【NN-M】`・`itunes:season` の順に決め、series.json の各シリーズの `season` と照合して seriesId を割り当てる
     season が決まらない回は、番外編と訂正表で外した回を除き、guid を `episodeGuids` と、題名の末尾のシリーズ名を `feedSeriesName` と、この順に照合する
  3. Apple Podcasts の lookup API（最新の 200 回）で、guid が一致する回の `links["apple-podcasts"]` を書く
     取得に失敗したら警告だけを出し、`links` を触らずに同期を続ける
  4. 環境変数に Spotify の認証情報（`docs/HARNESS.md` §5）があれば、Spotify の Web API の最新の 50 回を取得し、公開日（UTC の日付）と均した題が一致し、`links["spotify"]` を持たない回に URL を書く
     認証情報が無いときと取得に失敗したときは警告だけを出し、`links` を触らずに同期を続ける
     一度書いた URL は上書きせず、複数の回に当たる回は結ばない
  5. 結果サマリを stdout へ
     未割当は「規則で確定」（season が決まらず guid もシリーズ名も当たらない回・番外編・訂正表で外した回）と「シリーズ未作成」に割って数える
     Apple Podcasts と Spotify の回の URL を持つ回と結べなかった回も、基盤ごとに数える
  6. `--existing-issue-titles`（既存の issue の題の入力）と `--survey-issues-out`（書き出し先）を渡したときだけ、「シリーズ未作成」の season のうちシーズン調査の issue がまだ無いものについて、issue の題と本文を JSON のファイルへ書く
  7. `--report-out`（書き出し先）を渡したときだけ、前回の episodes.json との差（新しい回・割当が変わった回・フィードから消えた回）を、題とシリーズ名の表の Markdown で書く
  8. `--backfill` を渡したときだけ、3 と 4 の最新の取得の代わりに、URL を持たない古い回だけの URL を取得する
     取得済みの URL は取り直さない
     Apple Podcasts は、URL を持たない回を題で 1 回ずつ Search API へ検索し、`guid` が一致した回の URL を書く
     Spotify は、URL を持たない回のうち最も古い回の公開日まで、回の一覧をさかのぼる
     `sync.yml` の手動の起動の入力 `backfill` を選ぶと、この引数が渡る
- 運用: `.github/workflows/sync.yml` が配信日（月曜と木曜）の夜に `pnpm sync` を走らせる
  `episodes.json` が `syncedAt` の外で変わったら、ブランチ `sync/episodes` から main への PR を開き、取り込むかは人間がマージで決める
  同じ run で、シリーズ未作成の season ごとにシーズン調査の issue を起票する
  起票された issue から `series.json` へシリーズを足し、管理画面で代表点を置くか位置なしにする → コミット
  手を入れる先は手動層の `series.json`・`loci.geojson`・`season-corrections.json` だけで、`episodes.json` は毎回フィードから組み直すので編集しない
  例外は各回の `links` で、同期は前回の `episodes.json` の同じ guid の回から引き継ぎ、Apple Podcasts の URL は取得できた回だけ、Spotify の URL は URL を持たない回にだけ書く
  未割当を溜める置き場も持たず、いま何が未割当かは `episodes.json` の `seriesId` が持つ
- 静的サイトなので、実行時に RSS を取得しない。同期は常にビルド前のデータ更新として行う

## 6. ディレクトリ構造

ルートは**プロジェクトの文書と運用設定**だけを持ち、Next.js アプリは `web/` 配下に隔離する。
このリポジトリは `catalog/`（人間キュレーション層）と RSS 同期スクリプトを持つので、
`src/` の隣に `catalog/` が並ぶと「これは Next.js が読むのか、ビルド前に走る何かなのか」が
構造から読めなくなる。境界をディレクトリで引けば、その問いが起きる場所そのものが無くなる。

```
.
├── README.md              # リポジトリの玄関。GitHub がここを描く
├── LICENSE                # GitHub がライセンス欄に出す
├── CLAUDE.md              # セッションの入口（規約・git）
├── biome.json             # lint と整形の設定。root からリポジトリ全体を見る
├── biome-plugins/         # `biome.json` が読む自前の lint の規則（GritQL）
├── catalog/               # 人間キュレーション層と時代区分。アプリの外なのでルート側
├── docs/                  # リポジトリ自身の文書
│   ├── VISION.md          # なぜ作るかと、画面の判断の基準
│   ├── ARCHITECTURE.md    # この文書（現況）
│   ├── HARNESS.md         # 検証と実行環境と運用の手順
│   ├── adr/               # 決定と経緯。1決定1レコード
│   └── sources/           # `catalog/` の値の典拠。1 シリーズ 1 ファイル
├── mise.toml              # [tools] のみ。ランタイム版管理
├── .github/               # workflows・issue / PR テンプレ
├── .claude/               # settings・hooks・同梱 skill・rules/（規範。共有の雛形からの写し）
└── web/                   # アプリ本体。判定の口 `pnpm check` はこの中で打つ
    ├── CLAUDE.md          # 空殻（本文はルート）
    ├── src/               # Next.js が束ねる範囲。置き場は `.claude/rules/layers.md` が正（`app/` の構造は App Router の規約）
    ├── public/            # そのまま配信される静的ファイル。中身は生成物なので追跡しない
    ├── scripts/           # `web/` から走らせる補助スクリプト（同期の部品と取得の境界は `sync/`）
    ├── tests/             # `src/` に併置しないテスト
    ├── package.json       # 依存とタスクの定義
    ├── next.config.ts     # ビルドと配信の設定（static export / GitHub Pages）
    └── tsconfig.json / postcss.config.mjs / vitest.config.ts / vitest-setup.ts
```

`web/CLAUDE.md` は空殻——`create-next-app` の生成物やエージェントが `web/` 直下へ規約を
書き足すのを、先に場所を埋めて防ぐ。本文はルートの `CLAUDE.md` とこの文書。

ルートに残るのは、道具がその位置を要求するものだけである（理由は [ADR-20260906-docs-under-docs（文書を `docs/` に置く）](adr/20260906-docs-under-docs.md)）。

`docs/sources/` はシリーズごとに 1 ファイルを持つ。
ファイルの在るシリーズは裏どりが済んでおり、ファイルの無いシリーズは未調査である。
`catalog/` はアプリの外なので**ルート側**に置く。

`web/scripts/` はこれと別枠になる。`tsconfig.json` の `paths` も vitest の alias も `web/` の中で
解決するので、`web/` の道具立てに依るスクリプトはルートへ出さず `web/scripts/` に置く。
RSS 同期（`sync-feed.ts`）は `web/src/` のモジュールを import し `pnpm` の scripts から走るので、ビルド前処理もここに入る。
`web/scripts/` の各スクリプトが import してよい相手の正は `.claude/rules/layers.md`。
`catalog/` の検査はスクリプトを持たず、`web/tests/catalog.test.ts` が L2 で回す（`HARNESS.md`）。

## 7. 意図的にやらないこと

- **OpenHistoricalMap と連動しない**。第二段階で図形を取得する元の候補の一つに留める
- **番組の説明文・ロゴ・カバーアートを使わない**
  載せるのはシリーズ名とエピソードタイトルだけ
- **公開サイトにユーザ登録・コメント等の動的機能を持たない**。static export の前提から外れる
  データの編集は手元の管理画面が担い、公開サイトの成果物に含まれない
- **第一段階で Point 以外の図形を持たない**。版図や経路の精緻な図形は第二段階で足す
- **シリーズ間の明示的な関連リンク（`related` のような属性）を持たない**（§4）
- **実行時に RSS を取得しない**。同期は常にビルド前（§5）

## 8. 持ち越した開いた問い

構造に関わる未決で、該当 issue に着手するときに解く。

- 一つのエピソードが複数シリーズに跨る回（対談・番外編）の見せ方
  `seriesId` は単数 nullable なので、一つの回は一つのシリーズにだけ入る
  番外編と、割当キーのどれにも当たらない特別編はどのシリーズにも割り当たらず、詳細カードはシリーズに割り当たった回だけを出す
  番外編・特別編を詳細カードに出すと決めたときに、どのシリーズの下に見せるかを決める
- 位置なしのシリーズに第二段階の事物を持たせるか
  第一段階の規則は「事物を持たない」で、代表点を持たないことは段階を問わず決まっている
  #111 に着手するときに決める
