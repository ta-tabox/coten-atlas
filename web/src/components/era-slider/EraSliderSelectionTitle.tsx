/**
 * era スライダーの見出しに、選択中のシリーズの題名を描く部品を置く。
 * どのシリーズを選んでいるかは持たず、呼び出し側が題名を渡す。
 *
 * 期間は帯の両端の下の年が示すので、見出しには出さない。
 */

import Tooltip from "@/components/shared/Tooltip";

type EraSliderSelectionTitleProps = {
  title: string;
};

/**
 * 題名を太字で 1 行に描く。
 * 題名が行に収まらなければ末尾を省略し、全文はマウスを載せると出るツールチップ（`Tooltip`）で示す。
 */
export default function EraSliderSelectionTitle({
  title,
}: EraSliderSelectionTitleProps) {
  return (
    <Tooltip text={title}>
      <p className="min-w-0 truncate font-heading text-[0.875rem] font-bold text-heading">
        {title}
      </p>
    </Tooltip>
  );
}
