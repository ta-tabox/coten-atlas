/**
 * `MapCanvas` が求め、デスクトップの幅の `DesktopMapOverlays` とスマホの幅の `MobileMapSheet` の両方へ渡す、一覧・詳細・era スライダーの値の型を置く。
 */

import type { ComponentProps } from "react";
import type EraSlider from "@/components/era-slider/EraSlider";
import type SeriesDetailBody from "@/components/series-detail/SeriesDetailBody";
import type SeriesPanelBody from "@/components/series-panel/SeriesPanelBody";

/** 一覧パネルとシートの一覧に並べる区画とタグの絞り込み。 */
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
