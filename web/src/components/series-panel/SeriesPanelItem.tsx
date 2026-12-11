"use client";

/**
 * 一覧パネルの区画に並べるシリーズ 1 件を、選択のボタンとして表示する。
 *
 * 選択を保持しない。
 * 選択中かどうかは props で受け取り、押されたシリーズの id は `onSelect` で返す。
 */

import type { MouseEvent } from "react";
import PressRipple from "@/components/press-ripple/PressRipple";
import { usePressRipple } from "@/components/press-ripple/use-press-ripple";
import RowChevron from "@/components/series-row/RowChevron";
import { formatTimeRange } from "@/lib/format";
import { type Series, TIME_RANGE_UNTIMED } from "@/lib/schema/series";

type SeriesPanelItemProps = {
  series: Series;
  isSelected: boolean;
  onSelect: (seriesId: string) => void;
};

/**
 * `series` の名前と年代を、押すと `onSelect` を呼ぶボタンで表示する。
 * 選択中なら、文字の色に加えて、名前の左の赤い点と太字で示す。
 * 選択中でない行は、右端に山形を出す。
 * 押すと、押した位置から波を出す。
 *
 * `timeRange` が `TIME_RANGE_UNTIMED` のシリーズは年を持たないので、年代の行を出さない。
 */
export default function SeriesPanelItem({
  series,
  isSelected,
  onSelect,
}: SeriesPanelItemProps) {
  const { ripple, startRipple, clearRipple } = usePressRipple();

  function press(event: MouseEvent<HTMLButtonElement>): void {
    onSelect(series.id);
    startRipple(event);
  }

  return (
    <button
      type="button"
      onClick={press}
      aria-current={isSelected ? "true" : undefined}
      className={`group relative w-full cursor-pointer overflow-hidden py-2 pr-9 pl-4 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-point ${isSelected ? "font-bold text-selected" : ""}`}
    >
      {/* 選択中の行に付ける赤い点は名前の左の余白に置き、名前と年代の頭をそろえたままにする。 */}
      {isSelected && (
        <span
          aria-hidden="true"
          className="absolute top-[1.05rem] left-1 size-2 rounded-full bg-selected"
        />
      )}
      <span data-series-title className="block text-[0.9rem]">
        {series.title}
      </span>
      {series.timeRange !== TIME_RANGE_UNTIMED && (
        <span className="block text-[0.75rem] font-normal text-ink-muted tabular-nums">
          {formatTimeRange(series.timeRange)}
        </span>
      )}
      {!isSelected && <RowChevron isPressed={ripple !== null} />}
      <PressRipple origin={ripple} onEnd={clearRipple} />
    </button>
  );
}
