"use client";

/**
 * 地図の上に出る候補の一覧に並べる、シリーズ 1 件の行を描く部品を置く。
 * 押した後の処理は持たず、`onPress` を受ける側が決める。
 */

import PressRippleButton from "@/components/press-ripple/PressRippleButton";
import RowChevron from "@/components/series/RowChevron";
import { formatTimeRange } from "@/lib/format";
import { type Series, TIME_RANGE_UNTIMED } from "@/lib/schema/series";

type SeriesCandidateRowProps = {
  series: Series;
  /** 押下を受けたら true、他の行の押下を待っていて受けなければ false を返す。 */
  onPress: (seriesId: string) => boolean;
};

/**
 * `series` の名前と年代を、押すと `onPress` を呼ぶボタンで表示する。
 * `onPress` が押下を受けたときだけ、押した位置から波を出す。
 * `timeRange` が `TIME_RANGE_UNTIMED` のシリーズは年を持たないので、年代の行を出さない。
 */
export default function SeriesCandidateRow({
  series,
  onPress,
}: SeriesCandidateRowProps) {
  return (
    <PressRippleButton
      onPress={() => onPress(series.id)}
      className="group block w-full cursor-pointer py-2 pr-9 pl-4 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-point"
    >
      <span data-series-title className="block text-[0.9rem]">
        {series.title}
      </span>
      {series.timeRange !== TIME_RANGE_UNTIMED && (
        <span className="block text-[0.75rem] text-ink-muted tabular-nums">
          {formatTimeRange(series.timeRange)}
        </span>
      )}
      <RowChevron />
    </PressRippleButton>
  );
}
