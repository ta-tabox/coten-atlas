---
paths:
  - "**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}"
  - "**/*.{py,sh,bash,zsh,fish}"
  - "**/*.{sql,go,rs,rb,java,kt,vue,svelte,prisma}"
---

# コーディング規約のうち coten-atlas だけの規則

`coding.md`（共有の雛形とバイト一致させる配布物）に加えて読み込まれる。
雛形からの逸脱と追加だけを持ち、`coding.md` は書き換えない。

- **比喩は、使う場所で解けるときだけ使う**
  定義が同じ節にあるなら可、別のファイルにあるなら不可、どこにも無いなら不可
  読み手はその語を解く鍵を持っていないので、書き手にとっての短さが読み手にとっての遅さになる（#73）
- **欄（props・interface・型・zod スキーマの欄）・定数・型の JSDoc に、名前と型を日本語へ言い換えただけの文を書かない**（`coding.md`「コメント」節への追加）
  判定は「その文の情報が、付いている宣言の名前・型・シグネチャからすべて復元できるか」
  悪例は `onClose: () => void` に「閉じるボタンが押されたときに呼ぶ」、`series: Series` に「開いているシリーズ」
  名前と型に無い情報（並び順・キー・欠損時の値・単位・誰が作って誰へ渡すか）を足せないなら、JSDoc ごと書かない
- **引数から 1 つの値を求める関数（表の `get`）と、表の `to`・`format` の線引き**（skill `coding-standards`「命名の判断基準」の動詞の接頭辞の表への追加）
  例は `getDotColor`・`getEraWindow`
  引数の値全体を別の型へ写す関数は、表の `to` にする（`toSeries`・`toCssValue`）
  表示や投稿に出す文字列を組む関数は、表の `format` にする（`formatSeasonLabel`・`formatMessage`）
  `Of` で終わる名前を残すのは、可変長の引数を並べて包むファクトリ（`Array.of` に当たるもの）と、外部の API の名前だけにする
