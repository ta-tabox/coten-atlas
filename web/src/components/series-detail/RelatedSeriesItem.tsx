"use client";

/**
 * 関連するシリーズ 1 件を、シリーズの一覧と同じカード（`SeriesCard`）で描く部品を置く。
 * どのシリーズを並べるかは持たず、`RelatedSeriesList` が受け取る。
 */

import { Fragment } from "react";
import SeriesCard from "@/components/series/SeriesCard";
import SeriesTag from "@/components/series/SeriesTag";
import { formatTimeRange } from "@/lib/format";
import { TIME_RANGE_UNTIMED } from "@/lib/schema/series";
import type { RelatedSeries } from "@/lib/series/related-series";

type RelatedSeriesItemProps = {
  related: RelatedSeries;
  onSelect: (seriesId: string) => void;
};

/**
 * 1 行目に名前、2 行目に年代と関連とみなした理由の共有したタグを並べ、押すと `onSelect` を呼ぶ。
 * `timeRange` が `TIME_RANGE_UNTIMED` のシリーズは年を持たないので、2 行目に共有したタグだけを出す。
 */
export default function RelatedSeriesItem({
  related: { series, sharedTags },
  onSelect,
}: RelatedSeriesItemProps) {
  return (
    <SeriesCard
      title={series.title}
      detail={
        <>
          {series.timeRange !== TIME_RANGE_UNTIMED && (
            <span>
              {formatTimeRange(series.timeRange)}
              <span aria-hidden="true"> ／ </span>
            </span>
          )}
          <span data-shared-tags>
            <span className="sr-only">共有するタグ </span>
            {sharedTags.map((tag, index) => (
              // タグの間の空白は、読み上げで前後のタグが一語につながらないために置く。
              <Fragment key={tag}>
                {index > 0 && " "}
                <SeriesTag tag={tag} />
              </Fragment>
            ))}
          </span>
        </>
      }
      onPress={() => onSelect(series.id)}
    />
  );
}
