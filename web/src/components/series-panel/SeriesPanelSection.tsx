"use client";

/**
 * 一覧パネルの区画 1 つを、件数を添えた見出しと、シリーズの列で表示する。
 *
 * 選択を保持しない。
 * 選択中のシリーズは props で受け取り、シリーズの押下は `onSelect` で返す。
 */

import { type ReactNode, useId } from "react";
import { useReorderMotion } from "@/components/motion/use-reorder-motion";
import SeriesPanelItem from "@/components/series-panel/SeriesPanelItem";
import type { Series } from "@/lib/schema/series";

type SeriesPanelSectionProps = {
  /** 区画をテストが `data-section` で指すための名前。 */
  sectionKey: string;
  /** 区画の名前を兼ねる見出しの文字。 */
  heading: string;
  /** 見出しの頭に置く、区画の種類を示す記号。 */
  marker: ReactNode;
  seriesList: Series[];
  /** `seriesList` が空のときに一覧の代わりに出す文。 */
  emptyNote: string;
  /** 選択が無ければ null。 */
  selectedSeriesId: string | null;
  onSelect: (seriesId: string) => void;
};

/**
 * 見出しの下にシリーズの列を表示する。
 * シリーズの並びが変わると、選択中のシリーズの行だけを前の位置から今の位置へ滑らせ、ほかの行は今の位置で現れる。
 * `seriesList` が空なら、シリーズの列の代わりに `emptyNote` を出す。
 */
export default function SeriesPanelSection({
  sectionKey,
  heading,
  marker,
  seriesList,
  emptyNote,
  selectedSeriesId,
  onSelect,
}: SeriesPanelSectionProps) {
  const headingId = useId();
  const listRef = useReorderMotion<HTMLUListElement>(selectedSeriesId);

  return (
    <section
      aria-labelledby={headingId}
      data-section={sectionKey}
      className="shrink-0 rounded-box border border-rule p-1"
    >
      <h3
        id={headingId}
        className="flex items-center gap-1.5 px-1.5 py-1 font-heading text-[0.85rem] font-bold text-heading"
      >
        <span aria-hidden="true" className="flex-none">
          {marker}
        </span>
        <span className="min-w-0">{heading}</span>
        <span className="ml-auto flex-none text-[0.75rem] font-normal whitespace-nowrap text-ink-muted tabular-nums">
          {seriesList.length}件
        </span>
      </h3>

      <div className="pb-1">
        {seriesList.length === 0 ? (
          <p className="px-2 text-[0.85rem] text-ink-muted">{emptyNote}</p>
        ) : (
          <ul
            ref={listRef}
            className="mx-2 mt-1 flex flex-col divide-y divide-rule"
          >
            {seriesList.map((series) => (
              <li key={series.id} data-reorder-key={series.id}>
                <SeriesPanelItem
                  series={series}
                  isSelected={series.id === selectedSeriesId}
                  onSelect={onSelect}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
