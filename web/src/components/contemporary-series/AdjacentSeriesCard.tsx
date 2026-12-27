/**
 * 選択中のシリーズの前か後で最も近いシリーズ 1 件を、選択のボタンのカードとして描く部品を置く。
 * どのシリーズが最も近いかと、間の年数は求めず、使う側が渡す。
 */

import SeriesSelectButton from "@/components/series/SeriesSelectButton";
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
 * 見出し・間の年数・題名・年代を並べ、押すと `onSelect` を呼ぶ。
 * `adjacent` が null なら、押せない枠に「なし」と出す。
 */
export default function AdjacentSeriesCard({
  heading,
  adjacent,
  onSelect,
}: AdjacentSeriesCardProps) {
  if (adjacent === null) {
    return (
      <div className="h-full rounded-lg border border-dashed border-rule px-3 py-2.5 text-ink-muted">
        <p className="text-[0.75rem]">{heading}</p>
        <p className="text-[0.9rem]">なし</p>
      </div>
    );
  }

  const { series, distance } = adjacent;

  return (
    <SeriesSelectButton
      seriesId={series.id}
      onSelect={onSelect}
      className="flex h-full flex-col bg-paper py-2.5 pr-8 pl-3 hover:border-action"
      chevronPosition="top-1/2 right-3 -translate-y-1/2"
    >
      <span className="text-[0.75rem] text-ink-muted">
        {heading} <span className="tabular-nums">{distance}</span>
      </span>
      <span className="text-[0.9rem]">{series.title}</span>
      <span className="text-[0.75rem] text-ink-muted tabular-nums">
        {formatTimeRange(series.timeRange)}
      </span>
    </SeriesSelectButton>
  );
}
