/**
 * 一覧パネルや詳細を閉じる、閉じる向きを示すアイコンのボタンを描く部品を置く。
 * 閉じた後の処理は持たず、`onClick` を受ける側が決める。
 *
 * × は選択中のシリーズを示すチップが選択を外す操作に使うので、閉じる操作は向きのあるアイコンで見分けさせる。
 */

import ChevronDownIcon from "@/components/icons/ChevronDownIcon";
import PanelLeftCloseIcon from "@/components/icons/PanelLeftCloseIcon";
import PanelRightCloseIcon from "@/components/icons/PanelRightCloseIcon";
import Button from "@/components/shared/Button";

/** 閉じる向きごとのアイコン。 */
const COLLAPSE_ICONS = {
  left: PanelLeftCloseIcon,
  right: PanelRightCloseIcon,
  down: ChevronDownIcon,
} as const;

export type CollapseDirection = keyof typeof COLLAPSE_ICONS;

type CollapseButtonProps = {
  /** 画面に文字を出さないので、読み上げの名前になる文。 */
  label: string;
  direction: CollapseDirection;
  onClick: () => void;
  /** 渡すと、閉じる対象が開いていることを `aria-expanded` で伝える。 */
  isExpanded?: boolean;
};

/** `direction` の向きのアイコンを、押すと `onClick` を呼ぶボタンで描く。 */
export default function CollapseButton({
  label,
  direction,
  onClick,
  isExpanded,
}: CollapseButtonProps) {
  const Icon = COLLAPSE_ICONS[direction];

  return (
    <Button
      size="icon"
      onClick={onClick}
      aria-label={label}
      aria-expanded={isExpanded}
      data-collapse-direction={direction}
    >
      <Icon className="size-5" />
    </Button>
  );
}
