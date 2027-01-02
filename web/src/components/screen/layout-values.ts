/**
 * `MapCanvas` が求め、デスクトップの幅の `DesktopMapOverlays` とスマホの幅の `MobileMapSheet` の両方へ渡す、一覧・詳細・era スライダーの値の型と、詳細の値を求める関数を置く。
 * 一覧・詳細・era スライダーの部品の props は、ここの型に、部品ごとの操作と差し込む要素を足して作る。
 */

import { type EpisodesState, getSeriesEpisodesState } from "@/lib/episodes";
import type { EraScale } from "@/lib/era/scale";
import type { CurrentWindow } from "@/lib/era/window";
import { getPlaceName, type MapLocusCollection } from "@/lib/map/loci";
import type { Series, SeriesList } from "@/lib/schema/series";
import {
  type ContemporarySeriesValues,
  getAdjacentSeries,
  type SeriesSelection,
} from "@/lib/series/contemporary-series";
import {
  getRelatedSeries,
  type RelatedSeries,
} from "@/lib/series/related-series";
import type { PanelTag } from "@/lib/series/tag-filter";

/** 一覧パネルとシートの一覧に並べる、シリーズの区画とタグの絞り込み。 */
export type SeriesListValues = {
  /** `listSeriesOnMap` が並べた、地図に出ているシリーズ。 */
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
  /**
   * タグの絞り込みの列を開いているか。
   * シリーズを選択しても、横断テーマのモードを切り替えても、値を変えない。
   */
  isTagFilterOpen: boolean;
  onTagFilterOpenChange: (isOpen: boolean) => void;
};

/** 詳細カードとシートの詳細の両方に出す、選択中のシリーズとその地名・エピソード・関連するシリーズ。 */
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
};

/** 年表の期間の帯と地図の点が、どちらも読む、年表のカードが指すシリーズの id と、その id を書き換える関数。 */
export type SeriesHighlight = {
  /** マウスを載せているか、キーボードで選んでいるカードのシリーズの id で、どのカードも指していなければ null。 */
  seriesId: string | null;
  onChange: (seriesId: string | null) => void;
};

/** デスクトップの幅とスマホの幅の era スライダーが、同じ値を受け取る時代・位置・固定する窓。 */
export type EraSliderValues = EraScale & {
  position: number;
  onPositionChange: (position: number) => void;
  /**
   * 窓を固定するときに描く年の範囲で、固定しなければ null。
   * 固定している間は `position` から窓を求めず、トラック・つまみ・キーボードの操作を受けない。
   */
  lockedWindow: CurrentWindow | null;
};

/**
 * 選択中のシリーズ（`selection.series`）の地名・エピソード・関連するシリーズ・前後で最も近いシリーズを、事物（`loci`）・シリーズの全件（`seriesList`）・エピソードの取得の状態（`episodes`）から求め、年が重なるシリーズ（`selection.contemporarySeries`）とその地名を添えて返す。
 * `selection` が null なら null を返す。
 */
export function getSeriesDetailValues({
  loci,
  seriesList,
  episodes,
  selection,
}: {
  loci: MapLocusCollection;
  seriesList: SeriesList;
  episodes: EpisodesState;
  selection: SeriesSelection | null;
}): (SeriesDetailValues & ContemporarySeriesValues) | null {
  if (selection === null) {
    return null;
  }

  const { series: selectedSeries, contemporarySeries } = selection;

  return {
    series: selectedSeries,
    placeName: getPlaceName(loci, selectedSeries),
    episodes: getSeriesEpisodesState(episodes, selectedSeries.id),
    relatedSeries: getRelatedSeries(seriesList, selectedSeries),
    contemporarySeries: contemporarySeries.map((series) => ({
      series,
      placeName: getPlaceName(loci, series),
    })),
    adjacentSeries: getAdjacentSeries(seriesList, selectedSeries),
  };
}
