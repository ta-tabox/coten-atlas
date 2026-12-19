"use client";

/**
 * 関連するシリーズ 1 件を、シリーズの一覧の行と同じ見た目の選択のボタンとして描く部品を置く。
 * どのシリーズを並べるかは持たず、`RelatedSeriesSection` が持つ。
 */

import type { MouseEvent } from "react";
import PressRipple from "@/components/press-ripple/PressRipple";
import { usePressRipple } from "@/components/press-ripple/use-press-ripple";
import RowChevron from "@/components/shared/RowChevron";
import { formatTimeRange } from "@/lib/format";
import type { RelatedSeries } from "@/lib/map/related-series";
import { TIME_RANGE_UNTIMED } from "@/lib/schema/series";

type RelatedSeriesItemProps = {
  related: RelatedSeries;
  onSelect: (seriesId: string) => void;
};

/**
 * 1 行目に名前、2 行目に年代と関連とみなした理由の共有したタグを並べ、右端に山形を出す。
 * 押すと `onSelect` を呼び、押した位置から波を出す。
 *
 * `timeRange` が `TIME_RANGE_UNTIMED` のシリーズは年を持たないので、2 行目に共有したタグだけを出す。
 */
export default function RelatedSeriesItem({
  related: { series, sharedTags },
  onSelect,
}: RelatedSeriesItemProps) {
  const { ripple, startRipple, clearRipple } = usePressRipple();

  function press(event: MouseEvent<HTMLButtonElement>): void {
    onSelect(series.id);
    startRipple(event);
  }

  return (
    <button
      type="button"
      onClick={press}
      className="group relative w-full cursor-pointer overflow-hidden rounded-control border border-rule bg-paper py-2.5 pr-9 pl-3.5 text-left hover:border-point focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-point"
    >
      <span className="block text-[0.9rem]">{series.title}</span>
      <span className="block text-[0.75rem] text-ink-muted">
        {series.timeRange !== TIME_RANGE_UNTIMED && (
          <span className="tabular-nums">
            {formatTimeRange(series.timeRange)}
            <span aria-hidden="true"> ／ </span>
          </span>
        )}
        <span data-shared-tags>
          <span className="sr-only">共有するタグ </span>
          {sharedTags.join("・")}
        </span>
      </span>
      <RowChevron isPressed={ripple !== null} />
      <PressRipple origin={ripple} onEnd={clearRipple} />
    </button>
  );
}
