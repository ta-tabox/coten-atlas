"use client";

/**
 * 一覧の切り替えのタブ 1 つを、名前と件数で描く部品を置く。
 * 2 つのタブを並べる枠は `SeriesListModeTabs` が持つ。
 * 選んでいる側の白い背景は持たず、`ToggleBackground` が描く。
 */

type SeriesListModeTabProps = {
  label: string;
  /** 名前の右に添える、タブを選ぶと一覧に並ぶシリーズの数。 */
  count: number;
  isSelected: boolean;
  /** 選んでいないタブを押したときだけ呼ぶ。 */
  onPress: () => void;
};

/** 名前と件数を並べたタブを描き、選んでいる間は件数を太字の色で示す。 */
export default function SeriesListModeTab({
  label,
  count,
  isSelected,
  onPress,
}: SeriesListModeTabProps) {
  return (
    <button
      type="button"
      aria-pressed={isSelected}
      onClick={() => {
        if (!isSelected) {
          onPress();
        }
      }}
      className={`flex min-h-8 cursor-pointer items-center justify-center gap-1 rounded-control-inner px-1 text-[0.8125rem] whitespace-nowrap font-medium transition-colors duration-200 motion-reduce:transition-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-point ${isSelected ? "text-heading" : "text-ink-muted hover:text-ink"}`}
    >
      {label}
      {/* 件数の桁数が変わっても名前の位置が変わらないよう、3 桁が収まる幅を常に空けておく。 */}
      <span
        className={`min-w-6.5 text-center text-[0.75rem] tabular-nums ${isSelected ? "font-bold text-point" : ""}`}
      >
        {count}
      </span>
    </button>
  );
}
