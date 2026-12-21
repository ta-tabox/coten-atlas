/**
 * 年の範囲を、年表の横棒の左端と幅（どちらも枠に対する 0..1）に直す純関数を置く。
 * 横棒の描画と、年表に載せるシリーズの選び方は持たず、画面の部品と `contemporary-series.ts` が持つ。
 */

import type { SeriesTimeRange } from "@/lib/schema/series";

/**
 * 枠に対する横棒の左端と幅で、どちらも 0..1。
 * `left + width` は 1 を超えない。
 */
export type BarSpan = {
  left: number;
  width: number;
};

/** `value` を 0..1 の範囲に切る。 */
function clamp01(value: number): number {
  return Math.min(Math.max(value, 0), 1);
}

/**
 * 年の範囲（`range`）の横棒を、枠にする年の範囲（`frame`）の中での左端と幅（0..1）にして返す。
 * 枠の外へはみ出す部分は、左端を 0、右端を 1 で切る。
 * 枠と年が 1 年も重ならなければ、幅 0 を返す。
 *
 * どちらも両端の年を含むので、年 `y` の左端は `y - frame.start`、右端は `y + 1 - frame.start` を枠の年数で割った位置にする。
 * 1 年だけの範囲も幅を持つ。
 */
export function getBarSpan(
  range: SeriesTimeRange,
  frame: SeriesTimeRange,
): BarSpan {
  const frameYears = frame.end - frame.start + 1;
  const left = clamp01((range.start - frame.start) / frameYears);
  const right = clamp01((range.end + 1 - frame.start) / frameYears);

  return { left, width: right - left };
}
