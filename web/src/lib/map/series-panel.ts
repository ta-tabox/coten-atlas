/**
 * 一覧パネルに並べるシリーズを、地図に出ている区画と地図に出ない区画へ分ける。
 *
 * 地図に出ているかは `@/lib/map/layers/shared` の `seriesIdsOnMapIn` で決め、地図の円を描くレイヤと同じ判定を使う。
 * 位置なしのシリーズの大半は `timeRange` が `TIME_RANGE_UNTIMED` でカレントウィンドウと比べられないので、位置なしの区画はカレントウィンドウで絞らずに全件を入れる。
 * 描画（React）と選択の状態はここに置かない。
 */

import type { CurrentWindow } from "@/lib/era/window";
import { getShownSeries } from "@/lib/map/contemporary-series";
import { seriesIdsOnMapIn } from "@/lib/map/layers/shared";
import type { MapLocusCollection } from "@/lib/map/loci";
import {
  ANCHOR_UNLOCATED,
  type Series,
  type SeriesList,
  TIME_RANGE_UNTIMED,
} from "@/lib/schema/series";

/** `getSeriesPanelSections` が作り、`SeriesPanel` が区画ごとに描く、一覧パネルの二つの区画のシリーズ。 */
export type SeriesPanelSections = {
  /**
   * カレントウィンドウと重なる事物を持つシリーズ。
   * `getSeriesPanelSections` は `timeRange` の `start` の昇順で、同じ年は `seriesList` の並び順を保つ。
   * `getSelectionPanelSections` は選択中のシリーズを先頭に、年が重なるシリーズを重なりの割合の大きい順に並べる。
   */
  onMap: Series[];
  /**
   * `anchor` が `ANCHOR_UNLOCATED` のシリーズの全件。
   * カレントウィンドウによらず、`seriesList` の並び順を保つ。
   */
  unlocated: Series[];
};

/**
 * シリーズ（`series`）が扱う年代の始まりの年を、地図の区画を並べるキーとして返す。
 * `timeRange` が `TIME_RANGE_UNTIMED` なら throw する。
 *
 * スキーマは `TIME_RANGE_UNTIMED` を位置なしのシリーズにしか許さないので、地図に出ているシリーズで throw したらスキーマの検査を通っていない。
 */
function getStartYear(series: Series): number {
  if (series.timeRange === TIME_RANGE_UNTIMED) {
    throw new Error(
      `シリーズ ${series.id} は地図に出ているのに時期を持たない（anchor=${series.anchor}）`,
    );
  }

  return series.timeRange.start;
}

/**
 * `seriesList` を、`currentWindow` の地図に `loci` の事物が出ているシリーズと、位置なしのシリーズの二つの区画へ分けて返す。
 * どちらにも当たらないシリーズ（代表点を持つがカレントウィンドウと重ならない）は、どちらの区画にも入れない。
 */
export function getSeriesPanelSections({
  seriesList,
  loci,
  currentWindow,
}: {
  seriesList: SeriesList;
  loci: MapLocusCollection;
  currentWindow: CurrentWindow;
}): SeriesPanelSections {
  const idsOnMap = seriesIdsOnMapIn(currentWindow, loci);

  const onMap = seriesList
    .filter((series) => idsOnMap.has(series.id))
    .toSorted((a, b) => getStartYear(a) - getStartYear(b));
  const unlocated = seriesList.filter(
    (series) => series.anchor === ANCHOR_UNLOCATED,
  );

  return { onMap, unlocated };
}

/**
 * `seriesList` のうち、横断テーマのモードで一覧に並べる位置なしのシリーズを、`seriesList` の並び順のまま返す。
 * 該当が無ければ空配列を返す。
 *
 * 位置なしのシリーズは地図にも era スライダーにも関わらないので、カレントウィンドウとタグの絞り込みでは絞らない。
 */
export function listCrossThemeSeries(seriesList: SeriesList): Series[] {
  return seriesList.filter((series) => series.anchor === ANCHOR_UNLOCATED);
}

/**
 * シリーズを選んでいる間の一覧パネルの区画を返す。
 * 地図の区画には、選択中のシリーズ（`selectedSeries`）を先頭に、年が重なるシリーズ（`contemporarySeries`）を渡された順で並べ、`currentWindow` の地図に `loci` の事物が出ないシリーズは除く。
 * `selectedSeries` が時期を持たなければ地図の区画を空にし、null なら `getSeriesPanelSections` の区画をそのまま返す。
 *
 * 選択中の地図は選択中のシリーズと年が重なるシリーズの点だけを描くので、地図の区画も同じシリーズに絞り、選択中のシリーズを探さずに読めるよう先頭へ置く。
 * `contemporarySeries` は `@/lib/map/contemporary-series` の `getContemporarySeries` が重なりの割合の大きい順に返した値を渡す。
 */
export function getSelectionPanelSections({
  seriesList,
  loci,
  currentWindow,
  selectedSeries,
  contemporarySeries,
}: {
  seriesList: SeriesList;
  loci: MapLocusCollection;
  currentWindow: CurrentWindow;
  selectedSeries: Series | null;
  contemporarySeries: readonly Series[];
}): SeriesPanelSections {
  const sections = getSeriesPanelSections({ seriesList, loci, currentWindow });

  if (selectedSeries === null) {
    return sections;
  }

  const shownSeries = getShownSeries(selectedSeries, contemporarySeries);
  const idsOnMap = new Set(sections.onMap.map(({ id }) => id));

  return {
    ...sections,
    onMap: shownSeries.filter(({ id }) => idsOnMap.has(id)),
  };
}
