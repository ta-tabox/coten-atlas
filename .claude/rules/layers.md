---
paths:
  - "**/src/**"
  - "**/scripts/**"
---

# 置き場と依存の向き（リポジトリの表）

`coding.md`「置き場と依存の向き」の規則を、このリポジトリの実在するモジュールに当てた表。
`docs/ARCHITECTURE.md` は境界の禁止則をここへ委ね、「正は `.claude/rules/layers.md`」の一行で指す。
パスは `web/` からの相対で書く。
ただし `catalog/` はリポジトリのルート直下にあって `web/` の外なので、ルートからの名前で書く。

## 境界を閉じるモジュール

| 境界 | 閉じるモジュール | fetch を呼ぶか | 他のモジュールが受け取るもの |
|---|---|---|---|
| `catalog/` のファイル | アプリのビルドと管理画面は `src/lib/catalog-dir.ts`（読みは `loadSeries`・`loadLoci`・`loadEras`、最後のコミットの版の読みは `loadCommittedLoci`、書きは `saveLoci`）、同期は `scripts/sync-feed.ts`（`catalog/` のパスは `scripts/sync/catalog-files.ts`、JSON の構文の検査は `scripts/sync/json-file.ts`） | 呼ばない | スキーマを通した `SeriesList`・`LocusCollection`・`EraList`・`EpisodeCollection`・`SeasonCorrectionList` |
| RSS（ネットワーク） | `scripts/sync-feed.ts` の `fetchFeed` | 呼ぶ | XML の文字列。`src/lib/feed/parse.ts` の `parseFeed` が検査済みの `FeedItem` の配列にする |
| Apple Podcasts の API（ネットワーク） | `scripts/sync/apple-podcasts.ts` の `fetchAppleLookup`・`fetchAppleUnlinked` | 呼ぶ | `src/lib/schema/apple-podcasts.ts` の `parseAppleResponse` を通した `AppleEpisode` の配列 |
| Spotify の API（ネットワーク） | `scripts/sync/spotify.ts` の `fetchSpotifyLatest`・`fetchSpotifyUnlinked` | 呼ぶ | `src/lib/schema/spotify.ts` の `parseSpotifyEpisodesPage` を通した `SpotifyEpisode` の配列（取得に失敗したら空配列） |
| 配信した `episodes.json`（ブラウザの fetch） | `src/lib/episodes.ts` の `fetchEpisodes` | 呼ぶ | `EpisodesResult`（`parseEpisodes` を通した `Episode` の配列か、取得の失敗） |
| ベースマップのスタイル（ブラウザの fetch） | `src/components/map/basemap/use-basemap-style.ts` の `useBasemapStyle` | 呼ぶ | 地名を日本語に、色を公開画面の配色にしたスタイルか、取得に失敗したときの `BASEMAP_STYLE_URL` |
| 管理画面の保存の API（HTTP） | 受け手は `src/app/admin/api/loci/route.dev.ts`、送り手は `src/lib/admin-api.ts` の `patchLocus` | 送り手だけが呼ぶ | 受け手は `parseLocusPatch` を通した `LocusPatch`、送り手は `parseSaveResult` を通した保存しなかった理由の文の配列 |
| ブラウザの URL と履歴（`location`・`history`・`popstate`） | 公開の画面は `src/components/screen/use-url-state.ts`（クエリ文字列と状態の写し方は `src/lib/map/url-state.ts`） | 呼ばない | 選択中のシリーズの id と era スライダーの位置 |
| MapLibre の DOM とイベント（公開の地図の画面・source・layer） | `src/components/map/MapCanvas.tsx`（source と layer は子の `src/components/map/layers/SeriesLayers.tsx`、クラスターの source と layer はその子の `src/components/map/layers/ClusterLayers.tsx`、選択中の点をクラスターの上に描くのはその子の `src/components/map/layers/SelectedSeriesCircleLayer.tsx`、地図の error からベースマップの失敗を判定するのは子のフック `src/components/map/basemap/use-basemap-failure.ts`） | 呼ばない | 描画だけで、値は返さない |
| MapLibre の DOM とイベント（公開の地図の点の判定） | 押した位置の判定は子のフック `src/components/map/pointer/use-overlap-candidates.ts`、マウスを載せた点の判定は子のフック `src/components/map/pointer/use-hover-tooltip.ts`、どの点の取得も `src/components/map/pointer/targets-under.ts` | 呼ばない | 押した位置の候補の `seriesId` の配列 |
| MapLibre の DOM とイベント（公開の地図の動き） | 描く事物のクラスターへのまとめは子のフック `src/components/map/layers/use-clusters.ts`、クラスターが現れる・消える動きは子のフック `src/components/map/motion/use-cluster-presence.ts`、点が現れる・消える動きは子のフック `src/components/map/motion/use-point-presence.ts`（どちらも feature-state と filter へ設定する）、その二つの毎フレームの書き換えは孫のフック `src/components/map/motion/use-presence-frames.ts`、選択の変化を知らせるのは子のフック `src/components/map/motion/use-selection-change.ts`、その知らせを受けて選んだ点の動きを paint へ設定するのは子のフック `src/components/map/motion/use-point-motion.ts`、同じ知らせを受けて粒を描くのは子の `src/components/map/motion/SelectionParticles.tsx`、選んだ代表点への地図の中心の移動と、その移動と拡大・縮小のボタンの焦点が除く視野の余白は子のフック `src/components/map/use-map-viewport.ts` | 呼ばない | 描画だけで、値は返さない |
| MapLibre の DOM とイベント（公開の地図を動かすボタン） | 拡大と縮小は `src/components/map/controls/MapZoomControls.tsx`、北を上に戻すコンパスは `src/components/map/controls/MapCompass.tsx`（ズームと向きの変化の購読はどちらも子のフック `src/components/map/controls/use-map-camera-value.ts`）、デスクトップの幅で北を上に固定するのは `src/components/map/controls/MapNorthLock.tsx` | 呼ばない | 描画だけで、値は返さない |
| MapLibre の DOM とイベント（管理画面の地図） | `src/components/admin/map/**`（ベースマップは `EditorMap.tsx`、編集の機能ごとのレイヤはその子） | 呼ばない | ドラッグして離した事物の `LocusPatch` |

## 境界の禁止則

- `fetch` を呼ぶのは、「境界を閉じるモジュール」の表で fetch を呼ぶとした行の、閉じるモジュールだけにする
  ベースマップのうちこのリポジトリのコードが取得するのはスタイルの JSON だけにし、タイル・グリフ・スプライトは MapLibre が取得する
- `node:fs` を import してよいモジュールは biome が見る（`.claude/rules/languages/typescript.project.md`「機械が見ている分」）
  `"use client"` を付けたモジュールからは `node:fs` へ届かないので、`src/lib/catalog-dir.ts` を呼ぶのは Server Component と Route Handler（`src/app/page.tsx`・`src/app/admin/page.dev.tsx`・`src/app/admin/api/loci/route.dev.ts`）だけにする
- `catalog/` のファイルは `import` で読まず、`node:fs` か、`public/` へ複製したものを `fetch` で読む
  `catalog/` は `tsconfig.json` の `include` の外にあって `resolveJsonModule` も `.geojson` に効かないので、読み方を二つに限れば `tsconfig.json` にも `vitest.config.ts` にも手当てが要らない
- ブラウザが取得する自前の URL（`episodes.json`・MapLibre の worker）は、`src/lib/base-path.ts` の `BASE_PATH` を先頭に付けて組む
  GitHub Pages はリポジトリ名を挟んだ場所へ配信するので、付けないと公開後に 404 になる
- `catalog/`・`public/`・RSS から読んだ値は、読んだモジュールの中で `parseSeries`・`parseLoci`・`parseEras`・`parseEpisodes`・`parseFeed` を通してから渡す
  `tests/catalog.test.ts` は `catalog/` の現物しか見ないので、複製し損ねた値や 404 の HTML はこの検査でしか止まらない
- MapLibre が出す DOM は canvas のコンテナと attribution だけにし、`<Popup>` と built-in control（Navigation・Scale 等）を使わない
  地図の上に載せるものは React + Tailwind の overlay で書く
  理由は `docs/adr/20260831-map-dom-boundary.md` が持つ
- `maplibre-gl`・`react-map-gl/maplibre` を import してよいモジュールは biome が見る（`.claude/rules/languages/typescript.project.md`「機械が見ている分」）
  そのうち `src/lib/map/layers/shared.ts` が import するのは型だけにする（値と型の区別は biome では見分けられない）

## 層と、import してよい相手

置き場は `web/` からの相対の glob で書き、glob と違う層に入るファイルだけを名指す。
一つのファイルが複数の行に当たるときは、名指した行を glob の行より優先する。
`web/src` の追跡しているファイルがどれかの行の置き場に当たることは、`web/tests/layers.test.ts` が見る。

| 層 | 置き場 | import してよい相手 | 持つもの |
|---|---|---|---|
| 境界の検証 | `src/lib/schema/**` | `src/lib/schema/**` の中だけ | zod のスキーマと、そこから導く型・`parse*` の関数・ファイルをまたぐ参照の判定 |
| フィードの二段 | `src/lib/feed/parse.*`（XML の表記を均す）・`src/lib/feed/schema.*`（値の規則）・`src/lib/feed/__fixtures__/**` | `src/lib/feed/` の中だけ | 均した記録と、検査済みの `FeedItem` |
| 設定の定数 | `src/lib/base-path.*`・`src/lib/map/config.ts` | `src/lib/base-path.*` | 公開先のパスの接頭辞 `BASE_PATH`・ベースマップと worker の URL・地図の初期位置 |
| 純粋な計算 | `src/lib/anchor/**`・`src/lib/catalog-editor/**`・`src/lib/era/**`・`src/lib/gesture/**`・`src/lib/map/**`・`src/lib/series/**`・`src/lib/sheet/**`・`src/lib/motion/**`・`src/lib/links/**`・`src/lib/site/**`・`src/lib/feed/apple-links.*`・`src/lib/feed/assign.*`・`src/lib/feed/episode.*`・`src/lib/feed/spotify-links.*`・`src/lib/feed/uncreated-seasons.*`・`src/lib/feed/survey-issue.*`・`src/lib/feed/sync-report.*`・`src/lib/format.*`・`src/lib/unit-interval.*` | 境界の検証の型と定数・`src/lib/feed/schema.ts` の型・同じ層 | 関数とテスト |
| 境界 | `src/lib/catalog-dir.*`・`src/lib/episodes.*`・`src/lib/admin-api.*`・`scripts/sync/*` | 境界の検証・設定の定数・純粋な計算 | `node:fs`・`git`・`fetch` による読み書きと、境界の検証の呼び出し |
| 描画 | `src/components/**`（直下にはディレクトリだけを置き、フックは扱う機能のディレクトリに `use-*.ts` で置く） | 純粋な計算・境界の検証の型と定数・設定の定数・`src/lib/episodes.*`・`src/lib/admin-api.*`・同じ層 | React の部品とフックと、部品の隣の CSS |
| 配線 | `src/app/**`・`scripts/sync-feed.ts` | `src/app/**` は描画・`src/lib/catalog-dir.*`・純粋な計算・境界の検証、`scripts/` の配線はフィードの二段・純粋な計算・境界の検証・`scripts/sync/*` | 受け取り・呼び出し・出力 |
| スモークの機構 | `scripts/smoke.ts` | 設定の定数 | 配信物を開き、観測から違反を出す関数 |
| E2E の機構 | `scripts/e2e.ts` | `scripts/smoke.ts` | 画面の部品と地図の点の位置を求める関数と、一覧のカードと、描かれた MapLibre の地図を返す関数 |
| `globals.css` の読み込み | `scripts/globals-css.ts` | なし | 単体テストが見る `globals.css` と部品の隣の CSS の中身を返す関数 |
| コメントの検査 | `scripts/lint-comments.ts` | なし | コメントの禁止語の検査 |

## 一つしか無い状態の正

複数の部品が読む状態を並べる。
持つ部品は state を一つだけ持ち、読む部品へは props で渡す。

| 状態 | 持つ部品 | 書く部品 | 読む部品 |
|---|---|---|---|
| 選択中のシリーズ（`selectedSeriesId`） | `src/components/screen/use-url-state.ts` | `useMapSelection`・`SeriesPanelBody`・`ContemporarySeriesPanelBody`・`SeriesDetailBody`・`SeriesDetailSheetBody`・`SeriesDetailCard`・`EraSliderDeselectButton` | `SeriesLayers`・`SeriesPanelTagFilterSwitch`・`SeriesPanelBody`・`ContemporarySeriesPanelBody`・`SeriesDetailBody`・`SeriesDetailSheetBody`・`SeriesDetailCard` |
| era スライダーの位置（`eraPosition`） | `src/components/screen/use-url-state.ts` | `EraSlider`・`MapCanvas` | `EraSlider`・`SeriesLayers`・`SeriesPanelBody` |
| タグの絞り込みに使うタグ（`selectedTags`） | `src/components/map/MapCanvas.tsx` | `SeriesPanelTagFilterSection`・`MapCanvas` | `SeriesLayers`・`SeriesPanelTagFilterSection`・`SeriesPanelTagFilterSwitch`・`SeriesPanelBody`・`MobileMapSheet`・`DesktopMapOverlays` |
| タグの絞り込みの列を開いているか（`isTagFilterOpen`） | `src/components/map/MapCanvas.tsx` | `SeriesPanelTagFilterToggle`・`MobileMapSheet` | `SeriesPanelTagFilterSection` |
| エピソードの取得の状態（`EpisodesState`） | `src/components/screen/use-episodes.ts` | `useEpisodes` | `SeriesDetailBody`・`SeriesDetailSheetBody` |
| 重なった代表点の候補（`overlap`） | `src/components/map/pointer/use-overlap-candidates.ts` | `MapCanvas` | `SeriesCandidateOverlay` |
| 地図のズーム（`zoom`、クラスターの組み直しに使う） | `src/components/map/layers/use-clusters.ts` | `MapCanvas` | `useClusters` |
| 選択の変化（`change`） | `src/components/map/motion/use-selection-change.ts` | `MapCanvas` | `usePointMotion`・`SelectionParticles` |
| 横断テーマのモードか（`isCrossThemeOpen`） | `src/components/map/use-map-selection.ts` | `useMapSelection`・`SeriesListModeSwitch` | `MapCanvas`・`SeriesPanel`・`SeriesPanelBody`・`DesktopMapOverlays`・`MobileMapSheet`・`useListSheet` |
| 一覧のシートの段（`listSheet.stage`） | `src/components/map/use-list-sheet.ts` | `useMapSelection`・`MobileMapSheet`・`BottomSheet` | `MobileMapSheet`・`BottomSheet` |
| 詳細のシートの段（`detailSheetStage`） | `src/components/map/use-map-selection.ts` | `useMapSelection`・`MobileMapSheet`・`BottomSheet`・`SeriesDetailSheetBody` | `MobileMapSheet`・`BottomSheet`・`SeriesDetailSheetBody` |
| 詳細のシートで選んだタブ（`selectedId`） | `src/components/series-detail/SeriesDetailSheetBody.tsx` | `SeriesDetailSheetBody`・`SeriesDetailTabs` | `SeriesDetailSheetBody`・`SeriesDetailTabs` |
| シートの `half` と `expanded` の段で era スライダーを出すか（`listSheet.isEraSliderShown`） | `src/components/map/use-list-sheet.ts` | `MobileMapSheet`・`BottomSheet` | `MobileMapSheet`・`BottomSheet` |
| シートの目標の高さ（`sheetTargetHeightPx`） | `src/components/map/MapCanvas.tsx` | `BottomSheet` | `MapCanvas` |

## プロジェクト固有（育てる欄）

- 動きを扱う関数とフックは、一つの画面の要素の中だけで使うならその要素のディレクトリに、ほかの画面の要素からも使うなら `src/components/motion/` に置く
  要素のディレクトリに置いたまま外から使うと、関係の無い要素どうしが import し合う向きになる
- `src/components/motion/` の中は、並びの入れ替えは `reorder/`、中身の出入りと入れ替わりは `presence/`、高さの伸び縮みは `height/` に置き、動きを付けずに読むか待つだけの関数とフックは直下に置く
  直下にすべて並べると、何を動かすファイルかを名前の一覧から探すことになる
- 純粋な計算のうち、シリーズの選び方と並べ方と年表の位置は `src/lib/series/`、シートの段と高さは `src/lib/sheet/`、イージングと動きの値は `src/lib/motion/` に置き、`src/lib/map/` には地図と地図の画面の状態を扱う計算だけを置く
  `src/lib/map/` に置くと、地図に関わらない計算が在ることをディレクトリの名前から読めなくなる
- 公開の地図の部品とフックは `src/components/map/` の下に役割で分けて置き、ベースマップの取得と失敗は `basemap/`、source と layer とクラスターへのまとめは `layers/`、点が現れる・消える動きと選択の変化は `motion/`、押した位置とマウスを載せた位置の判定は `pointer/`、地図を動かすボタンと向きの固定は `controls/`、どれにも当たらない地図の組み立てと視野は直下に置く
  直下に並べると、足すたびにどの役割のファイルかを名前からしか読めなくなる
- 複数の画面の要素が使う見た目の部品は、シリーズを描くか選ばせる部品なら `src/components/series/` に置き、シリーズに限らず使える部品なら役割の名前のディレクトリ（ボタンは `button/`、開閉するパネルは `panel/`、スクロールの枠と留まる見出しは `scroll/`、外へのリンクは `link/`）に置く
  使う要素の数だけで一つのディレクトリに集めると、名前から中身を判断できなくなる
  色と位置を持たない線画は `src/components/icons/` に、フックと組で動く部品は機能ごとのディレクトリに置く
  外から使う部品が一つで、残りがその部品の中身だけに使われる組（`toggle/`）も、専用のディレクトリに置く
- 画面の一つの要素に属さない画面全体の状態と寸法（URL との同期・画面の幅・一覧パネルの寸法・エピソードの取得・両方の幅の配置へ渡す一覧と詳細と era スライダーの値の型）は `src/components/screen/` に置く
  地図の置き場に置くと、一覧パネルや詳細カードの配線が地図の置き場を import する向きになる
