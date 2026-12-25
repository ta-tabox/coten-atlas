/**
 * 動きの時間とイージングを、`globals.css` の `@theme` のトークンと同じ値で TypeScript から読める形にした表を置く。
 * 経過時間から動きの値を求める関数は持たず、動きを描く側の関数とフックが持つ。
 *
 * MapLibre の paint と Web Animations API は CSS 変数を読めないので、トークンと同じ値をここに生の値で持つ。
 */

/**
 * 動きの時間（ミリ秒）とイージングの制御点を、`globals.css` の `@theme` のトークン名から `--` を除いた名前をキーにして持つ表。
 * 値は同じ名前のトークンと一致させ、一致は `tests/motion-tokens.test.ts` が確かめる。
 */
export const MOTION_TOKENS = {
  "ease-tap": [0.13, 0.91, 0.91, 1],
  "duration-reorder": 400,
  "duration-tap": 640,
  "duration-release": 200,
  "duration-pulse": 1600,
} as const;

/** CSS のトークン `--ease-tap` と同じイージングの、Web Animations API の `easing` に渡す文字列。 */
export const EASE_TAP = `cubic-bezier(${MOTION_TOKENS["ease-tap"].join(", ")})`;
