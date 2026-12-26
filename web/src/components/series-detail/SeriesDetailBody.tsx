"use client";

/**
 * 選ばれたシリーズ 1 件の、デスクトップの幅の詳細カードの中身を描く部品を置く。
 * 外枠は `SeriesDetailCard`、スマホの幅のシートに置く中身は `SeriesDetailSheetBody` が持つ。
 *
 * 取得も絞り込みもせず、props で受け取った値だけを表示する。
 *
 * MapLibre の Popup を使わない理由は docs/adr/20260831-map-dom-boundary.md が正。
 */

import type { ReactNode } from "react";
import type { SeriesDetailValues } from "@/components/screen/layout-values";
import EpisodeList from "@/components/series-detail/EpisodeList";
import RelatedSeriesSection from "@/components/series-detail/RelatedSeriesSection";
import SeriesLabels from "@/components/series-detail/SeriesLabels";
import SeriesPeriodPlace from "@/components/series-detail/SeriesPeriodPlace";
import YouTubeChannelLink from "@/components/series-detail/YouTubeChannelLink";
import ScrollFrame from "@/components/shared/ScrollFrame";
import StickyHeader from "@/components/shared/StickyHeader";

/**
 * 枠（`CollapsiblePanel`）の `aria-labelledby` が参照する、`h2` の id。
 * 同時に開くカードは 1 枚なので固定値でよい。
 */
export const SERIES_DETAIL_TITLE_ID = "series-detail-title";

type SeriesDetailBodyProps = SeriesDetailValues & {
  onSelect: (seriesId: string) => void;
  /** 見出しの右端に置く、詳細を閉じるボタンで、無ければ null。 */
  closeButton: ReactNode | null;
};

/** `series` の詳細カードの中身を、上から下へ縦に並べて描く。 */
export default function SeriesDetailBody({
  series,
  placeName,
  episodes,
  relatedSeries,
  onSelect,
  closeButton,
}: SeriesDetailBodyProps) {
  return (
    <>
      <header className="px-panel-inset pb-2">
        <div className="flex items-start gap-3">
          <h2
            id={SERIES_DETAIL_TITLE_ID}
            className="grow font-heading text-[1.2rem] font-bold text-heading"
          >
            {series.title}
          </h2>

          {closeButton}
        </div>

        {/* 年代と地名が 1 行に収まるよう、閉じるボタンの下まで使う。 */}
        <SeriesPeriodPlace
          key={series.id}
          series={series}
          placeName={placeName}
        />
        <SeriesLabels series={series} />
      </header>

      {/*
        エピソードと関連するシリーズは一つの縦のスクロールに並べ、各区画の見出しはスクロールしても上端に残す。
        シリーズ名と年代はスクロールの外に置くので、エピソードの多いシリーズでも画面の外に出ない。
      */}
      <ScrollFrame className="scroll-frame-inset" hasEdge={false}>
        <section>
          <StickyHeader className="flex items-center justify-between gap-2 pt-4 pb-2">
            <h3 className="font-heading text-[0.85rem] tracking-[0.04em] text-ink-muted">
              エピソード
            </h3>
            <YouTubeChannelLink />
          </StickyHeader>

          <EpisodeList state={episodes} />
        </section>

        <RelatedSeriesSection
          relatedSeries={relatedSeries}
          onSelect={onSelect}
        />
      </ScrollFrame>
    </>
  );
}
