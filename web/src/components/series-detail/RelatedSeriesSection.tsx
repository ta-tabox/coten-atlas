"use client";

/**
 * 詳細カードの、関連するシリーズを見出しと押せるボタンの並びで描く区画の部品を置く。
 * ボタンの並びは持たず、`RelatedSeriesList` が持つ。
 */

import StickyHeader from "@/components/scroll/StickyHeader";
import RelatedSeriesList from "@/components/series-detail/RelatedSeriesList";
import type { RelatedSeries } from "@/lib/series/related-series";

/**
 * 行の `section` の `aria-labelledby` が参照する、`h3` の id。
 * 同時に開く詳細カードは 1 枚なので固定値でよい。
 */
const RELATED_SERIES_TITLE_ID = "related-series-title";

type RelatedSeriesSectionProps = {
  /** 近い順に並べた関連するシリーズ。 */
  relatedSeries: RelatedSeries[];
  onSelect: (seriesId: string) => void;
};

/**
 * 関連するシリーズ（`relatedSeries`）を、渡された順に 1 件ずつ、押すと `onSelect` を呼ぶ枠付きのボタンで並べる。
 * `relatedSeries` が空なら、見出しごと何も描かない。
 */
export default function RelatedSeriesSection({
  relatedSeries,
  onSelect,
}: RelatedSeriesSectionProps) {
  if (relatedSeries.length === 0) {
    return null;
  }

  return (
    <section
      aria-labelledby={RELATED_SERIES_TITLE_ID}
      className="mt-4 border-t border-rule"
    >
      <StickyHeader className="pt-3 pb-1">
        <h3
          id={RELATED_SERIES_TITLE_ID}
          className="font-heading text-[0.85rem] tracking-[0.04em] text-ink-muted"
        >
          関連するシリーズ
        </h3>
      </StickyHeader>

      <RelatedSeriesList relatedSeries={relatedSeries} onSelect={onSelect} />
    </section>
  );
}
