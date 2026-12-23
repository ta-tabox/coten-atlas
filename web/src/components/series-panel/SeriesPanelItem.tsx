"use client";

/**
 * 一覧パネルの区画に並べるシリーズ 1 件を、選択のボタンとして表示する。
 *
 * 選択を保持しない。
 * 選択中かどうかは props で受け取り、押されたシリーズの id は `onSelect` で返す。
 */

import SeriesCard from "@/components/series/SeriesCard";
import { formatTimeRange } from "@/lib/format";
import { type Series, TIME_RANGE_UNTIMED } from "@/lib/schema/series";

type SeriesPanelItemProps = {
  series: Series;
  isSelected: boolean;
  onSelect: (seriesId: string) => void;
};

/**
 * `series` の名前と年代を、押すと `onSelect` を呼ぶカード（`SeriesCard`）で表示する。
 * `timeRange` が `TIME_RANGE_UNTIMED` のシリーズは年を持たないので、年代の行を出さない。
 */
export default function SeriesPanelItem({
  series,
  isSelected,
  onSelect,
}: SeriesPanelItemProps) {
  return (
    <SeriesCard
      title={series.title}
      detail={
        series.timeRange === TIME_RANGE_UNTIMED
          ? null
          : formatTimeRange(series.timeRange)
      }
      isSelected={isSelected}
      onPress={() => onSelect(series.id)}
    />
  );
}
