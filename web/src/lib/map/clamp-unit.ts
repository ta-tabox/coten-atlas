/**
 * 数を 0 以上 1 以下の範囲に収める純関数を置く。
 * 進み具合・割合・位置など、0..1 で持つ値を計算する関数が共有する。
 */

/** `value` を 0 以上 1 以下に収めて返す。 */
export function clampUnit(value: number): number {
  return Math.min(Math.max(value, 0), 1);
}
