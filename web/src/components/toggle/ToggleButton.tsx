/**
 * 二つから一つを選ぶ切り替えの、ボタン 1 つを描く部品を置く。
 * ボタンを並べる枠と、どちらを選んでいるかは `Toggle` が、選んでいる側の白い背景は `ToggleBackground` が持つ。
 */

/** 切り替えの大きさと角の形で、`small` と `medium` は中身の幅だけを取り、`wide` は親の幅いっぱいを 2 等分する。 */
export type ToggleVariant = "small" | "medium" | "wide";

/** 種類ごとの、ボタンの高さ・角・文字。 */
const VARIANT_CLASS_NAMES: Record<ToggleVariant, string> = {
  // 広い画面では、`Toggle` の `frame` の余白を足した高さを、`SeriesPanelTagFilter` のタグのボタンの高さに揃える。
  small:
    "h-6.5 rounded-full px-3 text-[0.8125rem] touch-area aria-pressed:font-bold max-md:h-8",
  // 右端のボタンが出入りしても行の高さが変わらないよう、`Toggle` の `frame` の余白を足した高さを、同じ行に並ぶ `Button` の高さに揃える。
  medium: "h-8.5 rounded-full px-1.75 text-[0.875rem] font-medium",
  wide: "min-h-9 rounded-control-inner px-1 text-[0.8125rem] font-medium",
};

type ToggleButtonProps = {
  label: string;
  /**
   * 名前の右に添える件数。
   * null なら添えない。
   */
  count: number | null;
  isSelected: boolean;
  variant: ToggleVariant;
  /** 選んでいないボタンを押したときだけ呼ぶ。 */
  onPress: () => void;
};

/**
 * 名前と件数を並べたボタンを描き、選んでいる間は、文字と件数の色を変える。
 * 押すと白い背景が滑るので、波は重ねない。
 */
export default function ToggleButton({
  label,
  count,
  isSelected,
  variant,
  onPress,
}: ToggleButtonProps) {
  return (
    <button
      type="button"
      aria-pressed={isSelected}
      onClick={() => {
        if (!isSelected) {
          onPress();
        }
      }}
      className={`relative flex cursor-pointer items-center justify-center gap-1 whitespace-nowrap transition-colors duration-200 motion-reduce:transition-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus ${VARIANT_CLASS_NAMES[variant]} ${isSelected ? "text-heading" : "text-ink-muted hover:text-ink"}`}
    >
      {label}
      {count !== null && (
        // 件数の桁数が変わってもボタンの幅が変わらないよう、3 桁が収まる幅を常に空けておく。
        <span
          className={`min-w-6 text-center text-[0.75rem] tabular-nums ${isSelected ? "font-bold text-active" : ""}`}
        >
          {count}
        </span>
      )}
    </button>
  );
}
