/**
 * 一覧パネルや詳細を閉じる、閉じる向きを示すアイコンのボタンを描く部品を置く。
 * 閉じた後の処理は持たず、`onClick` を受ける側が決める。
 *
 * × は選択中のシリーズを示すチップが選択を外す操作に使うので、閉じる操作は向きのあるアイコンで見分けさせる。
 */

import ChevronDownIcon from "@/components/icons/ChevronDownIcon";
import PanelLeftCloseIcon from "@/components/icons/PanelLeftCloseIcon";
import PanelRightCloseIcon from "@/components/icons/PanelRightCloseIcon";

/** 閉じる向きの名前と、その向きのアイコンとマウスを載せたときにアイコンをずらす向き。 */
const COLLAPSE_DIRECTIONS = {
  left: {
    Icon: PanelLeftCloseIcon,
    hoverShift: "group-hover:-translate-x-0.5",
  },
  right: {
    Icon: PanelRightCloseIcon,
    hoverShift: "group-hover:translate-x-0.5",
  },
  down: {
    Icon: ChevronDownIcon,
    hoverShift: "group-hover:translate-y-0.5",
  },
} as const;

export type CollapseDirection = keyof typeof COLLAPSE_DIRECTIONS;

type CollapseButtonProps = {
  /** 画面に文字を出さないので、読み上げの名前になる文。 */
  label: string;
  direction: CollapseDirection;
  onClick: () => void;
  /** 渡すと、閉じる対象が開いていることを `aria-expanded` で伝える。 */
  isExpanded?: boolean;
};

/** `direction` の向きのアイコンを、押すと `onClick` を呼ぶボタンで描き、マウスを載せるとアイコンをその向きへ少しずらす。 */
export default function CollapseButton({
  label,
  direction,
  onClick,
  isExpanded,
}: CollapseButtonProps) {
  const { Icon, hoverShift } = COLLAPSE_DIRECTIONS[direction];

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-expanded={isExpanded}
      data-collapse-direction={direction}
      className="group grid size-7 flex-none cursor-pointer place-items-center rounded-button border border-rule bg-paper text-ink-muted hover:border-point hover:text-ink focus-visible:outline-2 focus-visible:outline-point"
    >
      <Icon
        className={`size-5 transition-transform duration-200 ease-tap motion-reduce:transition-none ${hoverShift}`}
      />
    </button>
  );
}
