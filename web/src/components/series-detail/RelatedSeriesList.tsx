"use client";

/**
 * 関連するシリーズを、押せるボタンの並びで描く部品を置く。
 * どのシリーズを並べるかは決めず、`@/lib/series/related-series` の `getRelatedSeries` が選んだ結果を受け取る。
 */

import RelatedSeriesItem from "@/components/series-detail/RelatedSeriesItem";
import type { RelatedSeries } from "@/lib/series/related-series";

type RelatedSeriesListProps = {
  /** 近い順に並べた関連するシリーズ。 */
  relatedSeries: RelatedSeries[];
  onSelect: (seriesId: string) => void;
};

/** 関連するシリーズ（`relatedSeries`）を、渡された順に 1 件ずつ、押すと `onSelect` を呼ぶ枠付きのボタンで並べる。 */
export default function RelatedSeriesList({
  relatedSeries,
  onSelect,
}: RelatedSeriesListProps) {
  return (
    <ul className="flex flex-col gap-1.5 pb-1">
      {relatedSeries.map((related) => (
        <li key={related.series.id}>
          <RelatedSeriesItem related={related} onSelect={onSelect} />
        </li>
      ))}
    </ul>
  );
}
