"use client";

/**
 * シリーズの年代と代表点の地名を縦線で区切った 1 行と、年代の注釈の文を描く部品を置く。
 * 年代と地名のそれぞれの書き方は持たず、`SeriesPeriod` と `SeriesPlace` が持つ。
 */

import { useId, useLayoutEffect, useState } from "react";
import SeriesPeriod from "@/components/series-detail/SeriesPeriod";
import SeriesPlace from "@/components/series-detail/SeriesPlace";
import TimeRangeNoteButton from "@/components/series-detail/TimeRangeNoteButton";
import { useMeasureSheet } from "@/components/sheet-height/use-sheet-height";
import { type Series, TIME_RANGE_UNTIMED } from "@/lib/schema/series";

type SeriesPeriodPlaceProps = {
  series: Series;
  /**
   * 代表点の事物の地名。
   * 位置なしのシリーズは null。
   */
  placeName: string | null;
};

/**
 * `series` の年代と地名（`placeName`）を並べ、注釈の文を持つシリーズには、文を開閉する「諸説あり」のボタンを年代の直後に出す。
 * 年代と地名の片方しか無ければその片方だけを出し、どちらも無ければ何も描かない。
 *
 * 開閉の状態は `series` が替わっても残るので、使う側はシリーズごとに違う `key` を渡して閉じた状態に戻す。
 */
export default function SeriesPeriodPlace({
  series,
  placeName,
}: SeriesPeriodPlaceProps) {
  const [isNoteOpen, setIsNoteOpen] = useState(false);
  const noteId = useId();
  const measureSheet = useMeasureSheet();

  // 開閉はシートを描き直さずに行の高さを変えるので、描くたびに、中身に合わせるシートの高さを測り直す。
  useLayoutEffect(measureSheet);

  if (series.timeRange === TIME_RANGE_UNTIMED && placeName === null) {
    return null;
  }

  // 年代と地名の間の縦線は、後ろの要素の ::before が持つ。
  // 幅に収まらなければ、縦線を地名の先頭に付けたまま折り返す。
  return (
    <div className="mt-1 text-[0.85rem] text-ink-muted">
      <p className="flex flex-wrap items-center [&>*+*]:before:content-['｜']">
        {series.timeRange !== TIME_RANGE_UNTIMED && (
          <span className="flex items-center gap-1.5">
            <SeriesPeriod
              timeRange={series.timeRange}
              approximateYears={series.approximateYears ?? []}
            />
            {series.timeRangeNote !== undefined && (
              <TimeRangeNoteButton
                isOpen={isNoteOpen}
                noteId={noteId}
                onOpenChange={setIsNoteOpen}
              />
            )}
          </span>
        )}
        {placeName !== null && (
          <SeriesPlace
            name={placeName}
            anchorNote={series.anchorNote ?? null}
          />
        )}
      </p>
      {series.timeRangeNote !== undefined && (
        <p id={noteId} hidden={!isNoteOpen} className="mt-1">
          {series.timeRangeNote}
        </p>
      )}
    </div>
  );
}
