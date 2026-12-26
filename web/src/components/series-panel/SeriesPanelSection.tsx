"use client";

/**
 * 一覧パネルの区画 1 つを、シリーズの列で表示する。
 *
 * 選択を保持しない。
 * 選択中のシリーズは props で受け取り、シリーズの押下は `onSelect` で返す。
 */

import ReorderList from "@/components/motion/reorder/ReorderList";
import ReorderListItem from "@/components/motion/reorder/ReorderListItem";
import SeriesPanelItem from "@/components/series-panel/SeriesPanelItem";
import type { Series } from "@/lib/schema/series";

type SeriesPanelSectionProps = {
  /** 区画をテストが `data-section` で指すための名前。 */
  sectionKey: string;
  /** 画面には出さず、区画の名前として読み上げに使う。 */
  label: string;
  seriesList: Series[];
  /** `seriesList` が空のときに一覧の代わりに出す文。 */
  emptyNote: string;
  /** 選択が無ければ null。 */
  selectedSeriesId: string | null;
  onSelect: (seriesId: string) => void;
};

/**
 * シリーズの列を表示する。
 * シリーズの並びが変わると、選択中のシリーズの行だけを前の位置から今の位置へ滑らせ、ほかの行は今の位置で現れる。
 * `seriesList` が空なら、シリーズの列の代わりに `emptyNote` を出す。
 */
export default function SeriesPanelSection({
  sectionKey,
  label,
  seriesList,
  emptyNote,
  selectedSeriesId,
  onSelect,
}: SeriesPanelSectionProps) {
  return (
    <section aria-label={label} data-section={sectionKey} className="shrink-0">
      {seriesList.length === 0 ? (
        <p className="text-[0.85rem] text-ink-muted">{emptyNote}</p>
      ) : (
        <ReorderList
          focusKey={selectedSeriesId}
          className="flex flex-col gap-1.5"
        >
          {seriesList.map((series) => (
            <ReorderListItem key={series.id} itemKey={series.id}>
              <SeriesPanelItem
                series={series}
                isSelected={series.id === selectedSeriesId}
                onSelect={onSelect}
              />
            </ReorderListItem>
          ))}
        </ReorderList>
      )}
    </section>
  );
}
