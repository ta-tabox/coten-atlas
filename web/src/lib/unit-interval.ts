/**
 * 0 以上 1 以下の値（進み具合・割合・位置）を扱う純関数を置く。
 */

/** `value` を 0 以上 1 以下に収めて返す。 */
export function clampUnit(value: number): number {
  return Math.min(Math.max(value, 0), 1);
}
