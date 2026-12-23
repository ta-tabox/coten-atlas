/**
 * `MapCanvas` が求め、デスクトップの幅の `DesktopMapOverlays` とスマホの幅の `MobileMapSheet` の両方へ渡す、一覧・詳細・era スライダーの値の型と、詳細の値を求める関数を置く。
 * 一覧・詳細・era スライダーの部品の props は、ここの型に、部品ごとの操作と差し込む要素を足して作る。
 */

import { type EpisodesState, getSeriesEpisodesState } from "@/lib/episodes";
import type { CurrentWindow } from "@/lib/era/window";
import {
  type AdjacentSeries,
  getAdjacentSeries,
} from "@/lib/map/contemporary-series";
import { getPlaceName, type MapLocusCollection } from "@/lib/map/loci";
import { getRelatedSeries, type RelatedSeries } from "@/lib/map/related-series";
import type { PanelTag } from "@/lib/map/tag-filter";
import type { EraList } from "@/lib/schema/era";
import type { Series, SeriesList, TimedSeries } from "@/lib/schema/series";

/** 一覧パネルとシートの一覧に並べる、シリーズの区画とタグの絞り込み。 */
export type SeriesListValues = {
  /** `listSelectionPanelSeries` が並べた、地図に出ているシリーズ。 */
  seriesOnMap: Series[];
  /** `listCrossThemeSeries` が返した、位置なしのシリーズで、選択が無ければ `selectedTags` で絞ったもの。 */
  crossThemeSeries: Series[];
  /** true なら `crossThemeSeries`、false なら `seriesOnMap` の区画を出す。 */
  isCrossThemeOpen: boolean;
  /** 選択が無ければ null。 */
  selectedSeriesId: string | null;
  /** 帯に並べる順は配列の順。 */
  tags: PanelTag[];
  /**
   * 絞り込みに使うタグ。
   * 選択中（`selectedSeriesId` が null でない間）は保つだけで、シリーズを絞らない。
   * 絞り込んでいなければ空配列。
   */
  selectedTags: string[];
  /** タグが押されたときに押したタグを足し引きした配列を、絞り込みが解除されたときに空配列を渡して呼ぶ。 */
  onSelectedTagsChange: (tags: string[]) => void;
};

/** 詳細カードとシートの詳細に出す、選択中のシリーズとその地名・エピソード・関連するシリーズ・同じ時代のシリーズ。 */
export type SeriesDetailValues = {
  series: Series;
  /**
   * 代表点の事物の地名。
   * 位置なしのシリーズは null。
   */
  placeName: string | null;
  /** `series` に割り当てられたエピソードと、その取得の状態。 */
  episodes: EpisodesState;
  /** `getRelatedSeries` が近い順に選んだ、`series` に関連するシリーズと共有したタグ。 */
  relatedSeries: RelatedSeries[];
  /**
   * `getContemporarySeries` が重なりの割合の大きい順に返した、`series` と年が重なるシリーズ。
   * `series` が時期を持たなければ空配列。
   */
  contemporarySeries: TimedSeries[];
  /** `contemporarySeries` が空のときに代わりに出す、前後で最も近いシリーズ。 */
  adjacentSeries: AdjacentSeries;
};

/** デスクトップの幅とスマホの幅の era スライダーが、同じ値を受け取る時代・位置・固定する窓。 */
export type EraSliderValues = {
  eras: EraList;
  presentEnd: number;
  position: number;
  onPositionChange: (position: number) => void;
  /**
   * 窓を固定するときに描く年の範囲で、固定しなければ null。
   * 固定している間は `position` から窓を求めず、トラック・つまみ・キーボードの操作を受けない。
   */
  lockedWindow: CurrentWindow | null;
};

/**
 * 選択中のシリーズ（`selectedSeries`）の地名・エピソード・関連するシリーズ・前後で最も近いシリーズを、事物（`loci`）・シリーズの全件（`seriesList`）・エピソードの取得の状態（`episodes`）から求め、年が重なるシリーズ（`contemporarySeries`）を添えて返す。
 * 選択が無ければ null を返す。
 */
export function getSeriesDetailValues({
  loci,
  seriesList,
  episodes,
  selectedSeries,
  contemporarySeries,
}: {
  loci: MapLocusCollection;
  seriesList: SeriesList;
  episodes: EpisodesState;
  selectedSeries: Series | null;
  contemporarySeries: TimedSeries[];
}): SeriesDetailValues | null {
  if (selectedSeries === null) {
    return null;
  }

  return {
    series: selectedSeries,
    placeName: getPlaceName(loci, selectedSeries),
    episodes: getSeriesEpisodesState(episodes, selectedSeries.id),
    relatedSeries: getRelatedSeries(seriesList, selectedSeries),
    contemporarySeries,
    adjacentSeries: getAdjacentSeries(seriesList, selectedSeries),
  };
}
