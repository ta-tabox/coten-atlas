/**
 * `DesktopMapOverlays` と `MobileMapSheet` のテストが props に渡す、一覧・era スライダー・詳細の値を置く。
 * シリーズ・事物・時代区分の値は持たず、`map-catalog.ts` が持つ。
 */

import {
  ATHENS,
  ERAS,
  INITIAL_POSITION,
  OKANE,
  PRESENT_END,
  SPARTA,
} from "@/components/map/__fixtures__/map-catalog";
import type {
  EraSliderValues,
  SeriesDetailValues,
  SeriesListValues,
} from "@/components/screen/layout-values";
import { EPISODES_KIND } from "@/lib/episodes";
import type { Series } from "@/lib/schema/series";
import type { ContemporarySeriesValues } from "@/lib/series/contemporary-series";

/** 選択も絞り込みも無く、横断テーマのモードの外にいるときの一覧の値。 */
export const LIST_VALUES: SeriesListValues = {
  seriesOnMap: [SPARTA, ATHENS],
  crossThemeSeries: [OKANE],
  isCrossThemeOpen: false,
  selectedSeriesId: null,
  tags: [{ tag: "集団", seriesCount: 2 }],
  selectedTags: [],
  onSelectedTagsChange: () => {},
  isTagFilterOpen: false,
  onTagFilterOpenChange: () => {},
};

/** 選択が無く、窓を固定しないときの era スライダーの値。 */
export const ERA_SLIDER_VALUES: EraSliderValues = {
  eras: ERAS,
  presentEnd: PRESENT_END,
  position: INITIAL_POSITION,
  onPositionChange: () => {},
  lockedWindow: null,
};

/** `series` を選んだときの詳細の値を、関連するシリーズと同じ時代のシリーズを空にして返す。 */
export function getDetailValues(
  series: Series,
): SeriesDetailValues & ContemporarySeriesValues {
  return {
    series,
    placeName: null,
    episodes: { kind: EPISODES_KIND.loading },
    relatedSeries: [],
    contemporarySeries: [],
    contemporaryPlaceNames: new Map(),
    adjacentSeries: { before: null, after: null },
  };
}
