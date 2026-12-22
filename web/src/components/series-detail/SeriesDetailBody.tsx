"use client";

/**
 * 選ばれたシリーズ 1 件の詳細カードの中身を描く部品を置く。
 * 外枠は持たない。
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

/**
 * 枠（`SeriesDetailCard` の `aside` か、シート）の `aria-labelledby` が参照する、`h2` の id。
 * 同時に開くカードは 1 枚なので固定値でよい。
 */
export const SERIES_DETAIL_TITLE_ID = "series-detail-title";

type SeriesDetailBodyProps = SeriesDetailValues & {
  onSelect: (seriesId: string) => void;
  /** 見出しの上に置く、詳細の操作の行で、無ければ null。 */
  navigation: ReactNode | null;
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
  navigation,
  closeButton,
}: SeriesDetailBodyProps) {
  return (
    <>
      {navigation}
      <header className="flex items-start gap-3 border-b border-rule pb-3">
        <div className="grow">
          <h2
            id={SERIES_DETAIL_TITLE_ID}
            className="font-heading text-[1.2rem] font-bold text-heading"
          >
            {series.title}
          </h2>

          <div data-sheet-era-end>
            <SeriesPeriodPlace series={series} placeName={placeName} />
          </div>
          <SeriesLabels series={series} />
        </div>

        {closeButton}
      </header>

      {/*
        エピソードと関連するシリーズは一つの縦のスクロールに並べ、各区画の見出しはスクロールしても上端に残す。
        シリーズ名と年代はスクロールの外に置くので、エピソードの多いシリーズでも画面の外に出ない。
        overflow-y-auto だけを指定すると CSS が横の overflow も auto に変えて横スクロールバーが出るので、overflow-x-hidden を明示する。
      */}
      <div className="min-h-0 overflow-x-hidden overflow-y-auto overscroll-contain stable-scrollbar pr-1.5">
        <section>
          <div className="sticky top-0 z-10 flex items-center justify-between gap-2 bg-paper pt-4 pb-2">
            <h3 className="font-heading text-[0.85rem] tracking-[0.04em] text-ink-muted">
              エピソード
            </h3>
            <YouTubeChannelLink />
          </div>

          <EpisodeList state={episodes} />
        </section>

        <RelatedSeriesSection
          relatedSeries={relatedSeries}
          onSelect={onSelect}
        />
      </div>
    </>
  );
}
