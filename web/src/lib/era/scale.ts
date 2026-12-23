/**
 * era スライダーの目盛りの位置（era 空間）から西暦の年を求める純関数を置く。
 * 目盛りは era の列（`EraList`）の各区間を年の幅によらず等幅に並べた 0..1 の数直線（era 空間）で、区間の中は年を線形に割り振る。
 *
 * era 空間の位置・西暦の年・era の三つのうち、どれかから別のどれかを求める処理はこのモジュールに置く。
 * 区間は `start` を含み `end` を含まないので、境目は後ろの era に属する。
 * 終わっていない era の右端の年（`presentEnd`）は目盛りの定義に含まれるので、このモジュールで扱う。
 *
 * シリーズとカレントウィンドウは `window.ts` に置き、描画（React・MapLibre）はどちらのモジュールにも置かない。
 */

import { type Era, type EraList, getEndYear } from "@/lib/schema/era";
import { clampUnit } from "@/lib/unit-interval";

/**
 * 西暦の年と era 空間の位置を対応させる目盛り。
 * `eras` だけでは終わっていない era の右端が決まらないので、二つの値を組で渡す。
 */
export type EraScale = {
  eras: EraList;
  /** `end` が `ERA_END_PRESENT` の era の右端に置く年。 */
  presentEnd: number;
};

/** `positionToYear` と `currentWindow` が受け取る、目盛りの上の位置（`position`、0..1）。 */
export type EraSpacePosition = EraScale & { position: number };

type EraYears = {
  start: number;
  end: number;
};

/**
 * 矢印キー 1 回で動く幅を決める、era 1 つあたりの目盛りの数。
 * `<input type="range">` は整数の目盛りで値を持ち、矢印キー 1 回で 1 目盛り進む。
 */
export const STEPS_PER_ERA = 100;

/**
 * `presentDate` の西暦年を返す。
 *
 * `end` が `ERA_END_PRESENT` の era の右端に当たる年で、`positionToYear` と `currentWindow` へ渡す。
 * 日付を引数で受け取るのは、同じ引数へ常に同じ年を返すため。
 */
export function getPresentEnd(presentDate: Date): number {
  return presentDate.getFullYear();
}

/**
 * `era` の区間を、終わっていない era の右端を `presentEnd` で埋めて、両端とも年で持つ形にして返す。
 * `presentEnd` の検査は `getEndYear` が持つ。
 */
function getYears(era: Era, presentEnd: number): EraYears {
  return { start: era.start, end: getEndYear(era, presentEnd) };
}

/**
 * `position`（0..1）が `eras` の上で指す era の添字を返す。
 * 境目は後ろの era に属し、`position` が 1 なら最後の era を返す。
 * `position` が 0..1 の外なら、最も近い端の era を返す。
 */
export function eraIndexAt(position: number, eras: EraList): number {
  const clamped = clampUnit(position);

  // `clamped` が 1 のとき添字が `eras.length` になるので、最後の要素へ丸める。
  return Math.min(Math.floor(clamped * eras.length), eras.length - 1);
}

/**
 * `position`（0..1）が `eras` の上で指す西暦の年を、整数で返す。
 * `position` が 0 未満なら `eras` の最初の年を、1 を超えるなら最後の年を返す。
 *
 * 区間を等幅に並べ、区間の中は線形補間する。
 * 年は `catalog/` のどの欄も整数なので、補間の結果も四捨五入する。
 */
export function positionToYear({
  position,
  eras,
  presentEnd,
}: EraSpacePosition): number {
  const clamped = clampUnit(position);
  const index = eraIndexAt(clamped, eras);
  const withinEra = clamped * eras.length - index;
  const { start, end } = getYears(eras[index], presentEnd);

  return Math.round(start + (end - start) * withinEra);
}

/**
 * 西暦の年（`year`）を、`eras` の上の era 空間の位置（0..1）にして返す。
 * `year` が最初の era より前なら 0 を、最後の era の右端以降なら 1 を返す。
 *
 * `positionToYear` の逆の写像で、区間の中は線形に割り振る。
 */
export function yearToPosition({
  year,
  eras,
  presentEnd,
}: EraScale & { year: number }): number {
  const index = eras.findIndex((era) => year < getYears(era, presentEnd).end);

  if (index === -1) {
    return 1;
  }

  const { start, end } = getYears(eras[index], presentEnd);
  const withinEra = Math.max(year - start, 0) / (end - start);

  return (index + withinEra) / eras.length;
}

/**
 * 西暦の年（`year`）が、`eras` の最初の era の左端から最後の era の右端まで（両端を含む）に入るかを返す。
 * 最後の era が終わっていなければ、右端は `presentEnd` である。
 *
 * `yearToPosition` は範囲の外の年を 0 か 1 へ丸めるので、外から来た年を位置にする前に範囲の外を見分けるために呼ぶ。
 */
export function isYearInEraSpace({
  year,
  eras,
  presentEnd,
}: EraScale & { year: number }): boolean {
  const first = getYears(eras[0], presentEnd);
  const last = getYears(eras[eras.length - 1], presentEnd);

  return first.start <= year && year <= last.end;
}
