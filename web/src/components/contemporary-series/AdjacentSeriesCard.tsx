"use client";

/**
 * 選択中のシリーズの前か後で最も近いシリーズ 1 件を、選択のボタンのカードとして描く部品を置く。
 * どのシリーズが最も近いかと、間の年数は求めず、使う側が渡す。
 */

import type { MouseEvent } from "react";
import PressRipple from "@/components/press-ripple/PressRipple";
import { usePressRipple } from "@/components/press-ripple/use-press-ripple";
import RowChevron from "@/components/shared/RowChevron";
import { formatTimeRange } from "@/lib/format";
import type { TimedSeries } from "@/lib/schema/series";

type AdjacentSeriesCardProps = {
  /** 前か後のどちらのカードかを示す見出し。 */
  heading: string;
  /** 該当するシリーズが無ければ null。 */
  adjacent: {
    series: TimedSeries;
    /** 選択中のシリーズとの間の年数を「68年前」の形にした文字。 */
    distance: string;
  } | null;
  onSelect: (seriesId: string) => void;
};

/**
 * 見出し・間の年数・題名・年代を並べ、押すと `onSelect` を呼び、押した位置から波を出す。
 * `adjacent` が null なら、押せない枠に「なし」と出す。
 */
export default function AdjacentSeriesCard({
  heading,
  adjacent,
  onSelect,
}: AdjacentSeriesCardProps) {
  const { ripple, startRipple, clearRipple } = usePressRipple();

  if (adjacent === null) {
    return (
      <div className="h-full rounded-control border border-dashed border-rule px-3 py-2.5 text-ink-muted">
        <p className="text-[0.75rem]">{heading}</p>
        <p className="text-[0.9rem]">なし</p>
      </div>
    );
  }

  const { series, distance } = adjacent;

  function press(event: MouseEvent<HTMLButtonElement>): void {
    onSelect(series.id);
    startRipple(event);
  }

  return (
    <button
      type="button"
      onClick={press}
      className="group relative flex size-full cursor-pointer flex-col overflow-hidden rounded-control border border-rule bg-paper py-2.5 pr-8 pl-3 text-left hover:border-point focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-point"
    >
      <span className="text-[0.75rem] text-ink-muted">
        {heading} <span className="tabular-nums">{distance}</span>
      </span>
      <span className="text-[0.9rem]">{series.title}</span>
      <span className="text-[0.75rem] text-ink-muted tabular-nums">
        {formatTimeRange(series.timeRange)}
      </span>
      <RowChevron isPressed={ripple !== null} />
      <PressRipple origin={ripple} onEnd={clearRipple} />
    </button>
  );
}
