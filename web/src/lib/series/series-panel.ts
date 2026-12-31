/**
 * 一覧パネルに並べる地図に出ているシリーズと、横断テーマのモードで並べる位置なしのシリーズを選ぶ純関数を置く。
 *
 * 地図に出ているかは `@/lib/map/layers/shared` の `seriesIdsOnMapIn` で決め、地図の円を描くレイヤと同じ判定を使う。
 * 描画（React）と選択の状態はここに置かない。
 */

import type { CurrentWindow } from "@/lib/era/window";
import { seriesIdsOnMapIn } from "@/lib/map/layers/shared";
import type { MapLocusCollection } from "@/lib/map/loci";
import {
  ANCHOR_UNLOCATED,
  type Series,
  type SeriesList,
  TIME_RANGE_UNTIMED,
} from "@/lib/schema/series";
import {
  getShownSeries,
  type SeriesSelection,
} from "@/lib/series/contemporary-series";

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
 * `seriesList` のうち、横断テーマのモードで一覧に並べる位置なしのシリーズを、種別が `概念史` かを見ずに選び、`seriesList` の並び順のまま返す。
 * 該当が無ければ空配列を返す。
 *
 * 位置なしのシリーズは地図にも era スライダーにも関わらないので、カレントウィンドウでは絞らない。
 * タグの絞り込みは、呼び出し側が `getTaggedSeries` で絞った `seriesList` を渡して済ませる。
 */
export function listCrossThemeSeries(seriesList: SeriesList): Series[] {
  return seriesList.filter((series) => series.anchor === ANCHOR_UNLOCATED);
}

/**
 * 地図に出ているシリーズを、選択に応じて絞り、並べて返す。
 * 選択（`selection`）があれば、選択中のシリーズを先頭に、年が重なるシリーズを渡された順で続け、`currentWindow` の地図に `loci` の事物が出ないシリーズは除く。
 * 選択中のシリーズが時期を持たなければ空配列を返し、`selection` が null なら `listPanelSeries` の結果をそのまま返す。
 *
 * 選択中の地図は選択中のシリーズと年が重なるシリーズの点だけを描くので、一覧も同じシリーズに絞り、選択中のシリーズを探さずに読めるよう先頭へ置く。
 */
export function listSeriesOnMap({
  seriesList,
  loci,
  currentWindow,
  selection,
}: {
  seriesList: SeriesList;
  loci: MapLocusCollection;
  currentWindow: CurrentWindow;
  selection: SeriesSelection | null;
}): Series[] {
  const seriesOnMap = listPanelSeries({ seriesList, loci, currentWindow });

  if (selection === null) {
    return seriesOnMap;
  }

  const shownSeries = getShownSeries(selection);
  const idsOnMap = new Set(seriesOnMap.map(({ id }) => id));

  return shownSeries.filter(({ id }) => idsOnMap.has(id));
}
