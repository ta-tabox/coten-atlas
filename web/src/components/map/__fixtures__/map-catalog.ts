/**
 * 地図の画面のテストが渡す、シリーズ・事物・時代区分の値を置く。
 * 地図のモックと、部品を描く関数は持たず、使うテストが持つ。
 */

import type { MapLocusCollection } from "@/lib/map/loci";
import type { EraList } from "@/lib/schema/era";
import {
  ANCHOR_UNLOCATED,
  type Series,
  type SeriesList,
  type SeriesTimeRange,
  TIME_RANGE_UNTIMED,
  type TimedSeries,
} from "@/lib/schema/series";

/** スパルタの代表点の座標。 */
export const SPARTA_COORDINATES: [number, number] = [22.43, 37.08];

/** スパルタの代表点 1 件だけを持つ、地図に渡す `Locus` の全件。 */
export const LOCI: MapLocusCollection = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      geometry: { type: "Point", coordinates: SPARTA_COORDINATES },
      properties: {
        id: "sparta-city",
        seriesId: "sparta",
        name: "スパルタ",
        timeStart: -900,
        timeEnd: -200,
      },
    },
  ],
};

export const SPARTA: TimedSeries = {
  id: "sparta",
  title: "スパルタ",
  anchor: "sparta-city",
  timeRange: { start: -900, end: -200 },
  region: "ヨーロッパ",
  season: 2,
  links: {},
  tags: ["集団"],
};

/** `SPARTA` の年代。 */
export const SPARTA_TIME_RANGE: SeriesTimeRange = { start: -900, end: -200 };

/** 位置なしで時期を持たないシリーズ。 */
export const OKANE: Series = {
  ...SPARTA,
  id: "okane-no-rekishi",
  title: "お金の歴史",
  anchor: ANCHOR_UNLOCATED,
  timeRange: TIME_RANGE_UNTIMED,
  region: "地域なし",
  season: 12,
  tags: ["経済", "概念史"],
};

export const SERIES: SeriesList = [SPARTA, OKANE];

/** スパルタと同じ座標に代表点を持つシリーズ。 */
export const ATHENS: TimedSeries = { ...SPARTA, id: "athens", title: "アテネ" };

/** 重なる代表点を持つシリーズを含む、シリーズの全件。 */
export const OVERLAPPING_SERIES: SeriesList = [SPARTA, ATHENS, OKANE];

/**
 * 19 世紀の区間の中央が era 空間の `INITIAL_POSITION` に当たる時代区分。
 * 19 世紀は末尾の区間なので、`INITIAL_POSITION` は区間を足したときに合わせて直す。
 */
export const ERAS: EraList = [
  { id: "prehistory", label: "先史", start: -10000, end: -800 },
  { id: "ancient", label: "古代", start: -800, end: 550 },
  { id: "medieval", label: "中世", start: 550, end: 1800 },
  { id: "modern19", label: "19世紀", start: 1800, end: 1900 },
];

export const INITIAL_POSITION = 0.875;

export const PRESENT_END = 2026;
