/**
 * 選択中のシリーズと同じ時代のシリーズを、年の重なりと隔たりから選ぶ純関数を置く。
 * 地図の点の描き分けは持たず、`@/lib/map/layers/series-circle` が持つ。
 *
 * 重なりは、二つのシリーズの `timeRange` を両端を含む閉区間どうしとして比べる。
 * 割合の分母を二つの期間を合わせた年数にするのは、長いシリーズ（オスマン帝国 1299〜1922 年など）が選択中の期間を丸ごと覆うだけで上位に来ないようにするためである。
 * 割合は並べるためだけに使い、呼び出し側へ返さない。
 */

import type { EraScale } from "@/lib/era/scale";
import { getOverlapYears } from "@/lib/era/window";
import {
  isTimedSeries,
  type Series,
  type SeriesList,
  type SeriesTimeRange,
  type TimedSeries,
} from "@/lib/schema/series";

/**
 * 二つの年の範囲（`a` と `b`）が重なる年数を、二つを合わせた期間の年数で割った値を、0..1 で返す。
 * 重なる年が 1 年も無ければ 0 を返す。
 */
function getOverlapShare(a: SeriesTimeRange, b: SeriesTimeRange): number {
  const overlapYears = getOverlapYears(a, b);

  if (overlapYears === 0) {
    return 0;
  }

  const spanYears = Math.max(a.end, b.end) - Math.min(a.start, b.start) + 1;

  return overlapYears / spanYears;
}

/**
 * シリーズの全件（`seriesList`）のうち、選択中のシリーズ（`origin`）と年が重なるシリーズを、重なりの割合の大きい順に返す。
 * `origin` が null か、時期を持たないか、重なるシリーズが無ければ空配列を返す。
 *
 * 割合が同じシリーズは `seriesList` の並び順を保つので、同じシリーズを選び直しても並びは入れ替わらない。
 * `origin` 自身と、時期を持たないシリーズは返さない。
 */
export function getContemporarySeries(
  seriesList: SeriesList,
  origin: Series | null,
): TimedSeries[] {
  if (origin === null || !isTimedSeries(origin)) {
    return [];
  }

  return seriesList
    .filter(isTimedSeries)
    .filter((other) => other.id !== origin.id)
    .map((other) => ({
      series: other,
      share: getOverlapShare(origin.timeRange, other.timeRange),
    }))
    .filter(({ share }) => share > 0)
    .toSorted((a, b) => b.share - a.share)
    .map(({ series }) => series);
}

/**
 * 選択中のシリーズと、そのシリーズと年が重なるシリーズの組。
 * `getSeriesSelection` が同じシリーズから両方を求めて作り、選択が無いときは組の代わりに null を渡す。
 */
export type SeriesSelection = {
  series: Series;
  /** `getContemporarySeries` が重なりの割合の大きい順に返したシリーズ。 */
  contemporarySeries: TimedSeries[];
};

/**
 * 選択中のシリーズ（`selectedSeries`）と、シリーズの全件（`seriesList`）のうちそのシリーズと年が重なるシリーズの組を返す。
 * `selectedSeries` が null なら null を返す。
 */
export function getSeriesSelection(
  seriesList: SeriesList,
  selectedSeries: Series | null,
): SeriesSelection | null {
  if (selectedSeries === null) {
    return null;
  }

  return {
    series: selectedSeries,
    contemporarySeries: getContemporarySeries(seriesList, selectedSeries),
  };
}

/**
 * シリーズを選んでいる間に地図と一覧パネルへ出すシリーズを、選択中のシリーズを先頭に、年が重なるシリーズを渡された順で続けて返す。
 * 選択中のシリーズが時期を持たなければ空配列を返す。
 *
 * 地図の点と一覧パネルの地図の区画が同じシリーズを出すよう、どちらもこの関数で出すシリーズを決める。
 */
export function getShownSeries({
  series,
  contemporarySeries,
}: SeriesSelection): Series[] {
  if (!isTimedSeries(series)) {
    return [];
  }

  return [series, ...contemporarySeries];
}

/** 選択中のシリーズの前後で最も近いシリーズで、該当が無い側は null。 */
export type AdjacentSeries = {
  before: TimedSeries | null;
  after: TimedSeries | null;
};

/** 年表の 1 行に出す、同じ時代のシリーズとその地名。 */
export type ContemporarySeries = {
  series: TimedSeries;
  /**
   * 代表点の事物の地名。
   * 位置なしのシリーズは null。
   */
  placeName: string | null;
};

/** 選択中のシリーズと同じ時代のシリーズと、無いときに代わりに出すシリーズ。 */
export type ContemporarySeriesValues = {
  /**
   * `getContemporarySeries` が返した順の、同じ時代のシリーズと地名。
   * 選択中のシリーズが時期を持たなければ空配列。
   */
  contemporarySeries: ContemporarySeries[];
  /** `contemporarySeries` が空のときに代わりに出す、前後で最も近いシリーズ。 */
  adjacentSeries: AdjacentSeries;
};

/** 選択中のシリーズの期間の年表に、同じ時代のシリーズを並べて描くための値。 */
export type ContemporaryTimelineValues = ContemporarySeriesValues &
  EraScale & {
    /** 期間を年表の横幅にするので、時期を持つシリーズに限る。 */
    selectedSeries: TimedSeries;
  };

/**
 * 選択中のシリーズと年が重ならないシリーズのうち、選択中のシリーズより前に終わる最も近いもの（`before`）と、後に始まる最も近いもの（`after`）を返す。
 * 該当が無い側は null を返し、選択中のシリーズとの間の年数が同じシリーズは `seriesList` の先のものを返す。
 *
 * `origin` が null（選択が無い）か時期を持たないときは、比べる年が無く前後を決められないので、両方 null を返す。
 * 年が重なるシリーズは同時代なので前後の候補にせず、時期を持たないシリーズは年が無いので候補にしない。
 */
export function getAdjacentSeries(
  seriesList: SeriesList,
  origin: Series | null,
): AdjacentSeries {
  if (origin === null || !isTimedSeries(origin)) {
    return { before: null, after: null };
  }

  const originRange = origin.timeRange;
  let before: TimedSeries | null = null;
  let after: TimedSeries | null = null;
  let beforeEnd = Number.NEGATIVE_INFINITY;
  let afterStart = Number.POSITIVE_INFINITY;

  for (const other of seriesList) {
    if (other.id === origin.id || !isTimedSeries(other)) {
      continue;
    }

    if (
      other.timeRange.end < originRange.start &&
      other.timeRange.end > beforeEnd
    ) {
      before = other;
      beforeEnd = other.timeRange.end;
    }

    if (
      other.timeRange.start > originRange.end &&
      other.timeRange.start < afterStart
    ) {
      after = other;
      afterStart = other.timeRange.start;
    }
  }

  return { before, after };
}
