/**
 * シリーズを年の軸に並べる年表の、表示位置を求める純関数を置く。
 */

import type { SeriesTimeRange } from "@/lib/schema/series";
import { clampUnit } from "@/lib/unit-interval";

/**
 * 枠に対する横棒の左端と幅で、どちらも 0..1。
 * 描画する部品が枠の外へ横棒を出さずに配置へ使えるよう、`left + width` は 1 を超えない。
 */
export type BarSpan = {
  left: number;
  width: number;
};

/**
 * 年（`year`）の始まりが、枠にする年の範囲（`frame`）の左端から何割の所にあるかを返す。
 * 枠の外の年は、0 より小さいか 1 より大きい値になる。
 */
function getYearRatio(year: number, frame: SeriesTimeRange): number {
  return (year - frame.start) / (frame.end - frame.start + 1);
}

/**
 * 年の範囲（`range`）の横棒を、枠にする年の範囲（`frame`）の中での左端と幅（0..1）にして返す。
 * 枠の外へはみ出す部分は、左端を 0、右端を 1 で切る。
 * 枠と年が 1 年も重ならなければ、幅 0 を返す。
 *
 * どちらも両端の年を含むので、1 年だけの範囲も幅を持つ。
 */
export function getBarSpan(
  range: SeriesTimeRange,
  frame: SeriesTimeRange,
): BarSpan {
  const left = clampUnit(getYearRatio(range.start, frame));
  const right = clampUnit(getYearRatio(range.end + 1, frame));

  return { left, width: right - left };
}

/** 年の目盛り 1 つと、その年の始まりが枠の左端から何割の所にあるか（0..1）。 */
export type YearTick = {
  year: number;
  left: number;
};

/** 枠の両端の年の間に置く目盛りの最も多い数で、スマホの幅で年の文字が重ならない数にする。 */
const MAX_TICK_COUNT = 4;

/**
 * 枠の両端に置く年の文字と重ならないよう、目盛りを置かない両端の幅（枠に対する 0..1）。
 *
 * 10px の年の文字は幅 23px ほどで、最も狭い枠（幅 320px の端末で 278px）では、端から 40px（約 14%）より内側に中央を置けば重ならない。
 */
const TICK_EDGE_CLEARANCE = 0.15;

/** 切りのよい刻みの年数を、10 のべき乗との積で作るための数。 */
const TICK_STEP_BASES = [1, 2, 5];

/** 枠（`frame`）の両端の近くを除いて、刻み（`step` 年）の倍数の年の目盛りを、古い順に返す。 */
function listTicksByStep(frame: SeriesTimeRange, step: number): YearTick[] {
  const firstIndex = Math.ceil(frame.start / step);
  const lastIndex = Math.floor((frame.end - 1) / step);

  return Array.from({ length: Math.max(lastIndex - firstIndex + 1, 0) })
    .map((_, index) => (firstIndex + index) * step)
    .map((year) => ({ year, left: getYearRatio(year, frame) }))
    .filter(
      ({ left }) =>
        left >= TICK_EDGE_CLEARANCE && left <= 1 - TICK_EDGE_CLEARANCE,
    );
}

/**
 * 枠にする年の範囲（`frame`）の両端の年の間に置く、切りのよい年の目盛りを、古い順に返す。
 * 刻みは 1・2・5 と 10 のべき乗の積のうち、目盛りが `MAX_TICK_COUNT` 本以下に収まる最も細かいものにする。
 *
 * 枠の両端の年は返さず、間に置ける年が無ければ空配列を返す。
 */
export function listYearTicks(frame: SeriesTimeRange): YearTick[] {
  for (let scale = 1; ; scale *= 10) {
    for (const base of TICK_STEP_BASES) {
      const ticks = listTicksByStep(frame, base * scale);

      if (ticks.length <= MAX_TICK_COUNT) {
        return ticks;
      }
    }
  }
}
