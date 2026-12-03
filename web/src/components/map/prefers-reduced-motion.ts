/**
 * 端末が動きを減らす設定（`prefers-reduced-motion`）かを読む関数を置く。
 * 設定を読んで動きを止めるかの判断は持たず、呼ぶ部品とフックが持つ。
 */

/**
 * 端末が動きを減らす設定なら true を返す。
 * `matchMedia` を持たない環境では false を返す。
 */
export function prefersReducedMotion(): boolean {
  return (
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false
  );
}
