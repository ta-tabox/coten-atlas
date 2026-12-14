/**
 * era スライダーの見出しに、選択中のシリーズの題名を描く部品を置く。
 * どのシリーズを選んでいるかは持たず、呼び出し側が題名を渡す。
 *
 * 期間は帯の両端の下の年が示すので、見出しには出さない。
 */

type EraSliderSelectionTitleProps = {
  title: string;
};

/**
 * 題名を太字で 1 行に描く。
 * 題名が行に収まらなければ末尾を省略し、全文は `title` 属性に残してマウスを載せると出す。
 */
export default function EraSliderSelectionTitle({
  title,
}: EraSliderSelectionTitleProps) {
  return (
    <p
      title={title}
      className="min-w-0 truncate font-heading text-[0.875rem] font-bold text-heading"
    >
      {title}
    </p>
  );
}
