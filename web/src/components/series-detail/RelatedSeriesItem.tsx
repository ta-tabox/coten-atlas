"use client";

/**
 * 関連するシリーズ 1 件を、名前と共有したタグを並べた選択のボタンとして描く部品を置く。
 * どのシリーズを並べるかは持たず、`RelatedSeriesSection` が持つ。
 */

import type { MouseEvent } from "react";
import PressRipple from "@/components/press-ripple/PressRipple";
import { usePressRipple } from "@/components/press-ripple/use-press-ripple";
import type { RelatedSeries } from "@/lib/map/related-series";

type RelatedSeriesItemProps = {
  related: RelatedSeries;
  onSelect: (seriesId: string) => void;
};

/**
 * 左に名前、右端に関連とみなした理由の共有したタグを、名前より小さく薄い文字で置き、押すと `onSelect` を呼んで押した位置から波を出す。
 * 名前が行に収まらなければ末尾を省略し、全文は `title` 属性に残す。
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
      className="group relative flex w-full cursor-pointer items-baseline gap-3 overflow-hidden px-1 py-1.5 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-point"
    >
      <span
        title={series.title}
        className="min-w-0 grow truncate text-[0.85rem] text-link group-hover:underline"
      >
        {series.title}
      </span>{" "}
      <span data-shared-tags className="flex-none text-[0.7rem] text-ink-muted">
        <span className="sr-only">共有するタグ </span>
        {sharedTags.join("・")}
      </span>
      <PressRipple origin={ripple} onEnd={clearRipple} />
    </button>
  );
}
