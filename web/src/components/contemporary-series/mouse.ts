/**
 * 端末がマウスを持つか（`hover`）を読む関数を置く。
 */

/**
 * 主な入力がマウスのように要素の上に載せられる端末なら true を返す。
 * `matchMedia` を持たない環境では false を返す。
 */
export function readHasMouse(): boolean {
  return window.matchMedia?.("(hover: hover)").matches ?? false;
}
