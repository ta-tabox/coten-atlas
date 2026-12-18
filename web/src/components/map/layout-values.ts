/**
 * `MapCanvas` が求め、デスクトップの幅の `DesktopMapOverlays` とスマホの幅の `MobileMapSheet` の両方へ渡す、一覧・詳細・era スライダーの値の型と、詳細の値を求める関数を置く。
 * 一覧と era スライダーの値は `MapCanvas` の state と setter を並べるだけなので、求める関数を持たない。
 */

import type { ComponentProps } from "react";
import type EraSlider from "@/components/era-slider/EraSlider";
import type SeriesDetailBody from "@/components/series-detail/SeriesDetailBody";
import type SeriesPanelBody from "@/components/series-panel/SeriesPanelBody";
import { type EpisodesState, getSeriesEpisodesState } from "@/lib/episodes";
import { getPlaceName, type MapLocusCollection } from "@/lib/map/loci";
import { getRelatedSeries } from "@/lib/map/related-series";
import type { Series, SeriesList } from "@/lib/schema/series";

/**
 * 一覧パネルとシートの一覧に並べる区画とタグの絞り込みと、横断テーマのモードに入っているか。
 * モードの間は、一覧に横断テーマの区画を出させ、era スライダーの代わりに対象外と知らせる文を出させる。
 */
export type SeriesListValues = Omit<
  ComponentProps<typeof SeriesPanelBody>,
  "onSelect"
>;

/** 詳細カードとシートの詳細に出す、選択中のシリーズとその地名・エピソード・関連するシリーズ。 */
export type SeriesDetailValues = Pick<
  ComponentProps<typeof SeriesDetailBody>,
  "series" | "placeName" | "episodes" | "relatedSeries"
>;

/** デスクトップの幅とスマホの幅の era スライダーが、同じ値を受け取る props。 */
export type EraSliderValues = Pick<
  ComponentProps<typeof EraSlider>,
  "eras" | "presentEnd" | "position" | "onPositionChange" | "lockedWindow"
>;

/**
 * 選択中のシリーズ（`selectedSeries`）の地名・エピソード・関連するシリーズを、事物（`loci`）・シリーズの全件（`seriesList`）・エピソードの取得の状態（`episodes`）から求めて返す。
 * 選択が無ければ null を返す。
 */
export function getSeriesDetailValues({
  loci,
  seriesList,
  episodes,
  selectedSeries,
}: {
  loci: MapLocusCollection;
  seriesList: SeriesList;
  episodes: EpisodesState;
  selectedSeries: Series | null;
}): SeriesDetailValues | null {
  if (selectedSeries === null) {
    return null;
  }

  return {
    series: selectedSeries,
    placeName: getPlaceName(loci, selectedSeries),
    episodes: getSeriesEpisodesState(episodes, selectedSeries.id),
    relatedSeries: getRelatedSeries(seriesList, selectedSeries),
  };
}
