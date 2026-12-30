"use client";

/**
 * 詳細の区画を切り替えるタブの行を描く部品を置く。
 * どのタブを選んでいるかと区画の中身は持たず、`SeriesDetailSheetBody` が持つ。
 */

/** 詳細の区画の種類。 */
export type SeriesDetailTabId = "episodes" | "related" | "contemporary";

/** タブの行に並べるタブ 1 つ。 */
export type SeriesDetailTab = {
  id: SeriesDetailTabId;
  label: string;
  /**
   * 名前の右に添える、区画に並ぶシリーズの数。
   * null なら添えない。
   */
  count: number | null;
};

type SeriesDetailTabsProps = {
  /** 左から並べる順。 */
  tabs: readonly SeriesDetailTab[];
  selectedId: SeriesDetailTabId;
  /** 選んでいるタブを押したときも呼ぶ。 */
  onPress: (id: SeriesDetailTabId) => void;
};

/** `tabs` のタブを左から並べ、選んでいるタブを下線と太字で示す。 */
export default function SeriesDetailTabs({
  tabs,
  selectedId,
  onPress,
}: SeriesDetailTabsProps) {
  return (
    <div data-detail-tabs className="flex gap-4 border-b border-rule">
      {tabs.map(({ id, label, count }) => {
        const isSelected = id === selectedId;

        return (
          <button
            key={id}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onPress(id)}
            className={`-mb-px flex h-11 flex-none cursor-pointer items-center gap-1 border-b-2 text-[0.9375rem] whitespace-nowrap focus-visible:outline-2 focus-visible:-outline-offset-3 focus-visible:outline-focus ${isSelected ? "border-active font-bold text-heading" : "border-transparent font-medium text-ink-muted hover:text-ink"}`}
          >
            {label}
            {count !== null && (
              <span className="text-[0.75rem] tabular-nums">{count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
