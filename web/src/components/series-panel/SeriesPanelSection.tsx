"use client";

/**
 * 一覧パネルの区画 1 つを、シリーズの列で表示する。
 *
 * 選択を保持しない。
 * 選択中のシリーズは props で受け取り、シリーズの押下は `onSelect` で返す。
 */

import { useReorderMotion } from "@/components/motion/use-reorder-motion";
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
  const listRef = useReorderMotion<HTMLUListElement>(selectedSeriesId);

  return (
    <section
      aria-label={label}
      data-section={sectionKey}
      className="shrink-0 rounded-box border border-rule p-1"
    >
      <div className="pb-1">
        {seriesList.length === 0 ? (
          <p className="px-2 text-[0.85rem] text-ink-muted">{emptyNote}</p>
        ) : (
          <ul ref={listRef} className="mx-2 flex flex-col divide-y divide-rule">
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
