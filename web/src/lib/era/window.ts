/**
 * スライダーが指す時代に、各シリーズがどれだけ当てはまるかを扱う。
 * スライダーの位置の周りに年の範囲（カレントウィンドウ）を取り、シリーズの `timeRange` と比べて 0..1 の値にする。
 *
 * カレントウィンドウの取り方、窓とシリーズの重なり、重なりから表示の濃さへの変換はこのモジュールに置く。
 * カレントウィンドウでシリーズを絞る処理や並べる処理も、窓とシリーズの比較なのでこのモジュールに置く。
 * 窓もシリーズの `timeRange` も、両端の年を含む範囲として比べる。
 *
 * 位置と年の対応は `scale.ts` に置き、描画（React・MapLibre）はどちらのモジュールにも置かない。
 * 窓の幅・重なり率の分母・重なり率から濃さへの変換を選んだ理由は `docs/adr/20260907-era-space-window.md` が持つ。
 */

import {
  type EraScale,
  type EraSpacePosition,
  positionToYear,
  yearToPosition,
} from "@/lib/era/scale";
import type { YearRange } from "@/lib/era/year-range";
import {
  type Series,
  type SeriesTimeRange,
  TIME_RANGE_UNTIMED,
} from "@/lib/schema/series";
import { clampUnit } from "@/lib/unit-interval";

/**
 * スライダーの位置の周りに取るカレントウィンドウの幅を、era 空間の区間の数で表した値。
 * era 空間の 1 区間の幅を 1.0 とした割合で持つので、`eras` の区間を細かく割れば窓が跨る年数も細かくなる。
 */
export const WINDOW_WIDTH_IN_ERAS = 0.5;

/**
 * カレントウィンドウ（地図と一覧パネルが、シリーズを描くかと点の濃さを決めるのに使う年の範囲）の両端の年で、両端を含む。
 *
 * 選択が無いときは era スライダーの位置の周りに `WINDOW_WIDTH_IN_ERAS` 区間ぶん取り、シリーズを選んでいる間は選択中のシリーズの期間になる（`getEraWindow` が正）。
 * 選択中のシリーズの主題が現在まで続いていれば、`isOngoing` も写す。
 */
export type CurrentWindow = YearRange & Pick<SeriesTimeRange, "isOngoing">;

/**
 * 地図と一覧パネルが使うカレントウィンドウを返す。
 * 時期を持つシリーズ（`selectedSeries`）を選んでいる間は、その `timeRange` を返し、スライダーの位置（`position`）を使わない。
 * 選択が無いか、選択中のシリーズが時期を持たなければ、`position` の周りに取るカレントウィンドウ（`currentWindow`）を返す。
 *
 * 選択中は `position` を読まないので、呼び出し側が `position` を書き換えなければ、選択を外したときに選択の前の窓へ戻る。
 */
export function getEraWindow({
  position,
  eras,
  presentEnd,
  selectedSeries,
}: EraSpacePosition & { selectedSeries: Series | null }): CurrentWindow {
  if (
    selectedSeries !== null &&
    selectedSeries.timeRange !== TIME_RANGE_UNTIMED
  ) {
    return selectedSeries.timeRange;
  }

  return currentWindow({ position, eras, presentEnd });
}

/**
 * シリーズ（`selectedSeries`）を選んでいれば、era スライダーを固定して描かせる年の範囲（`window`）を返し、選択が無ければ null を返す。
 *
 * 選択中は窓を利用者が動かせないので、スライダーは `position` の周りでなく、地図と同じ `window` を描く。
 * 時期を持たないシリーズを選んでいる間も固定し、`getEraWindow` が返すスライダーの位置の周りの窓のまま動かさない。
 */
export function getLockedWindow(
  selectedSeries: Series | null,
  window: CurrentWindow,
): CurrentWindow | null {
  return selectedSeries === null ? null : window;
}

/** カレントウィンドウの両端を、era 空間の位置（0..1）で表したもの。 */
export type CurrentWindowPositions = {
  start: number;
  end: number;
};

/**
 * `position` の周りに取るカレントウィンドウの両端を、era 空間の位置（0..1）で返す。
 *
 * 幅は era 空間で `WINDOW_WIDTH_IN_ERAS` 区間ぶんである。
 * `position` が 0 や 1 に近いと窓の端が era 空間の外へ出るので、その端は 0 と 1 へ丸める。
 */
export function currentWindowPositions({
  position,
  eras,
}: Pick<EraSpacePosition, "position" | "eras">): CurrentWindowPositions {
  const eraWidthInPosition = 1 / eras.length;
  const windowWidthInPosition = WINDOW_WIDTH_IN_ERAS * eraWidthInPosition;
  const halfWindowWidth = windowWidthInPosition / 2;

  return {
    start: Math.max(position - halfWindowWidth, 0),
    end: Math.min(position + halfWindowWidth, 1),
  };
}

/**
 * 年の範囲（`window`）の両端を、era 空間の位置（0..1）にして返す。
 *
 * 窓を固定している era スライダーが、年で決まった窓の帯をトラックの上に描くために呼ぶ。
 */
export function getWindowPositions({
  window,
  eras,
  presentEnd,
}: EraScale & {
  window: CurrentWindow;
}): CurrentWindowPositions {
  return {
    start: yearToPosition({ year: window.start, eras, presentEnd }),
    end: yearToPosition({ year: window.end, eras, presentEnd }),
  };
}

/**
 * `position` の周りに取るカレントウィンドウの、両端の年を返す。
 *
 * `currentWindowPositions` が返す両端を、`positionToYear` で年へ変換する。
 * `position` が 0 や 1 に近いと窓の端が 0 と 1 へ丸められるぶん、窓が狭くなる。
 */
export function currentWindow({
  position,
  eras,
  presentEnd,
}: EraSpacePosition): CurrentWindow {
  const positions = currentWindowPositions({ position, eras });

  return {
    start: positionToYear({ position: positions.start, eras, presentEnd }),
    end: positionToYear({ position: positions.end, eras, presentEnd }),
  };
}

/**
 * 二つの年の範囲（`a` と `b`）が重なる年数を返す。
 * 重なる年が 1 年も無ければ 0 を返す。
 *
 * どちらも両端を含む閉区間として数えるので、端の年だけを共有する範囲は 1 を返す。
 */
export function getOverlapYears(a: YearRange, b: YearRange): number {
  const overlapYears = Math.min(a.end, b.end) - Math.max(a.start, b.start) + 1;

  return Math.max(overlapYears, 0);
}

/**
 * `window` と `timeRange` が重なる年数の割合を、0..1 で返す。
 * 重なる年が 1 年も無ければ 0 を返す。
 *
 * どちらも両端を含む閉区間なので、年数は `end - start + 1` で数える。
 * 分母は `window` と `timeRange` のうち年数が短い方なので、1 年のシリーズが `window` に収まれば 1 を、`window` を覆い尽くすシリーズも 1 を返す。
 */
export function overlapRatio(
  window: CurrentWindow,
  timeRange: SeriesTimeRange,
): number {
  const overlapYears = getOverlapYears(window, timeRange);

  if (overlapYears === 0) {
    return 0;
  }

  const shorterYears = Math.min(
    window.end - window.start + 1,
    timeRange.end - timeRange.start + 1,
  );

  return overlapYears / shorterYears;
}

/**
 * 重なり率 `ratio` を smoothstep（`r² (3 - 2r)`）へ通した濃さを、0..1 で返す。
 *
 * 0 と 1 で傾きが 0 になるので、シリーズが窓へ入る瞬間と窓から出る瞬間に濃さが跳ねない。
 * `ratio` が 0..1 の外なら 0 と 1 へ丸める。
 */
export function getFade(ratio: number): number {
  const clamped = clampUnit(ratio);

  return clamped * clamped * (3 - 2 * clamped);
}
