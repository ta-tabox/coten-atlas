---
paths:
  - "**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}"
---

# TypeScript / JavaScript のうち coten-atlas だけの規則

`typescript.md`（共有の雛形とバイト一致させる配布物）に加えて読み込まれる。
雛形からの逸脱と追加だけを持ち、`typescript.md` は書き換えない。

## 「無い」の表し方

自前の関数の戻り値・引数・変数で、該当なしを表す値は `null` にする。
`typescript.md` が求める「どちらかに決める」の、このリポジトリの答えである。

次の値は外部の API や言語が `undefined` を返す・求めるので、型を写すだけとして `undefined` のままにする。

- `Array.prototype.find`・`Map.get`・`Record` の添字の結果と、optional chaining の結果
- MapLibre の `getLayer`・`getSource`・`getStyle`、イベントの `originalEvent`、`dataset`
- React の属性を省くための `undefined`（`aria-current`・`data-*`・`cursor`）
- zod の `.optional()` と、それが導く省略できる欄（feed の `RawFeedItem` を含む）
- 環境変数（`Record<string, string | undefined>`）

テストのヘルパは、結果を `toBeUndefined()` で比べるだけの検索なので、`undefined` のままにする。
写した値を自前の関数が返すときは、`?? null` で `null` に揃える。
型を写すだけの自前の関数が戻り値の型に `undefined` を書くときは、その行の上に `// biome-ignore lint/plugin/no-undefined-return: <理由>` を置き、どの例外に当たるかを理由に書く。

## 機械が見ている分

表の全体と各規則を何のために見るかは `typescript.md`「機械が見ている分」が持ち、ここは雛形に無い規則だけを持つ。

| 規則 | 道具 | severity | 何のために |
|---|---|---|---|
| `node:fs` を import してよいのは `src/lib/catalog-dir.*`・`scripts/**`・`tests/**` だけ | biome `style/noRestrictedImports` | error | ブラウザに届くコードへ `node:fs` が混ざらない |
| `maplibre-gl`・`react-map-gl/maplibre` を import してよいのは `src/components/map/**`・`src/components/admin/map/**`・`src/lib/map/layers/shared.ts` だけ | 同上 | error | 地図の DOM への依存を、公開の地図と管理画面の地図の描画層と純粋な計算に閉じる |
| `src/lib/**` から `src/app/**` を import しない | 同上 | error | 依存を `src/app` から `src/lib` への一方向に保つ |
| `src/**`・`scripts/**` の関数の戻り値の型に `undefined` を書かない（テストと `scripts/lint-comments.ts` は除く） | biome のプラグイン `biome-plugins/no-undefined-return.grit` | error | 該当なしを `null` に揃えた後へ `undefined` が戻らない |
