/**
 * 一覧パネルに並べる地図に出ているシリーズと、横断テーマのモードで並べる位置なしのシリーズを選ぶ純関数を置く。
 *
 * 地図に出ているかは `@/lib/map/layers/shared` の `seriesIdsOnMapIn` で決め、地図の円を描くレイヤと同じ判定を使う。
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
 * `seriesList` のうち、`currentWindow` の地図に `loci` の事物が出ているシリーズを、`timeRange` の `start` の昇順で返す。
 * 同じ年のシリーズは `seriesList` の並び順を保ち、該当が無ければ空配列を返す。
 */
export function listPanelSeries({
  seriesList,
  loci,
  currentWindow,
}: {
  seriesList: SeriesList;
  loci: MapLocusCollection;
  currentWindow: CurrentWindow;
}): Series[] {
  const idsOnMap = seriesIdsOnMapIn(currentWindow, loci);

  return seriesList
    .filter((series) => idsOnMap.has(series.id))
    .toSorted((a, b) => getStartYear(a) - getStartYear(b));
}

/**
 * `seriesList` のうち、横断テーマのモードで一覧に並べる位置なしのシリーズを、`seriesList` の並び順のまま返す。
 * 該当が無ければ空配列を返す。
 *
 * 位置なしのシリーズは地図にも era スライダーにも関わらないので、カレントウィンドウでは絞らない。
 * タグの絞り込みは、呼び出し側が `getTaggedSeries` で絞った `seriesList` を渡して済ませる。
 */
export function listCrossThemeSeries(seriesList: SeriesList): Series[] {
  return seriesList.filter((series) => series.anchor === ANCHOR_UNLOCATED);
}

/**
 * シリーズを選んでいる間に、地図のシリーズのタブの件数に数え、スマホの幅の一覧のシートに並べるシリーズを返す。
 * 選択中のシリーズ（`selectedSeries`）を先頭に、年が重なるシリーズ（`contemporarySeries`）を渡された順で並べ、`currentWindow` の地図に `loci` の事物が出ないシリーズは除く。
 * `selectedSeries` が時期を持たなければ空配列を返し、null なら `listPanelSeries` の結果をそのまま返す。
 *
 * 選択中の地図は選択中のシリーズと年が重なるシリーズの点だけを描くので、一覧も同じシリーズに絞り、選択中のシリーズを探さずに読めるよう先頭へ置く。
 * `contemporarySeries` は `@/lib/map/contemporary-series` の `getContemporarySeries` が重なりの割合の大きい順に返した値を渡す。
 */
export function listSelectionPanelSeries({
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
}): Series[] {
  const seriesOnMap = listPanelSeries({ seriesList, loci, currentWindow });

  if (selectedSeries === null) {
    return seriesOnMap;
  }

  const shownSeries = getShownSeries(selectedSeries, contemporarySeries);
  const idsOnMap = new Set(seriesOnMap.map(({ id }) => id));

  return shownSeries.filter(({ id }) => idsOnMap.has(id));
}
