/**
 * 一つを選んで切り替えるトグルの、ボタン 1 つを描く部品を置く。
 * ボタンを並べる灰色の枠と、どれを選んでいるかは使う側が、選んでいる側の白い背景は `ToggleBackground` が持つ。
 */

type ToggleButtonProps = {
  label: string;
  /**
   * 名前の右に添える件数。
   * null なら添えない。
   */
  count: number | null;
  isSelected: boolean;
  /**
   * `small` は、文字と高さを一段小さくし、選んでいる間は名前も太字にする。
   * 省くと `medium` になる。
   */
  size?: "small" | "medium";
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
  size = "medium",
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
      className={`flex cursor-pointer items-center justify-center gap-1 rounded-full whitespace-nowrap transition-colors duration-200 motion-reduce:transition-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-point ${size === "small" ? "h-6 px-2.5 text-[0.75rem] aria-pressed:font-bold" : "h-6.5 px-2 text-[0.8125rem] font-medium"} ${isSelected ? "text-heading" : "text-ink-muted hover:text-ink"}`}
    >
      {label}
      {count !== null && (
        // 件数の桁数が変わってもボタンの幅が変わらないよう、3 桁が収まる幅を常に空けておく。
        <span
          className={`min-w-6 text-center text-[0.75rem] tabular-nums ${isSelected ? "font-bold text-point" : ""}`}
        >
          {count}
        </span>
      )}
    </button>
  );
}
