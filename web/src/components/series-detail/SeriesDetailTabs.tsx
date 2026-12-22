"use client";

/**
 * 詳細の区画を切り替えるタブの行を描く部品を置く。
 * どのタブを選んでいるかと区画の中身は持たず、`SeriesDetailSheetBody` が持つ。
 */

import type { ReactNode } from "react";

/** 詳細の区画の種類。 */
export type SeriesDetailTabId = "episodes" | "related";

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
  /**
   * 行の右端に置く、選んでいる区画の操作。
   * null なら置かない。
   */
  action: ReactNode;
};

/** `tabs` のタブを左から並べ、選んでいるタブを下線と太字で示し、右端に `action` を置く。 */
export default function SeriesDetailTabs({
  tabs,
  selectedId,
  onPress,
  action,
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
            className={`-mb-px flex h-10 flex-none cursor-pointer items-center gap-1 border-b-2 text-[0.875rem] whitespace-nowrap focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-point ${isSelected ? "border-point font-bold text-heading" : "border-transparent font-medium text-ink-muted hover:text-ink"}`}
          >
            {label}
            {count !== null && (
              <span className="text-[0.75rem] tabular-nums">{count}</span>
            )}
          </button>
        );
      })}
      {action !== null && (
        <div className="ml-auto min-w-0 self-center">{action}</div>
      )}
    </div>
  );
}
