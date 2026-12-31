/**
 * 二つから一つを選ぶ切り替えを、灰色の枠・選んでいる側の白い背景・2 つのボタンで描く部品を置く。
 * どちらを選んでいるかは保持せず、使う側が持つ。
 */

import ToggleBackground from "@/components/toggle/ToggleBackground";
import ToggleButton, {
  type ToggleVariant,
} from "@/components/toggle/ToggleButton";

/** 種類ごとの、枠の幅・列・余白（`frame`）と、選んでいる側の背景の角（`background`）。 */
const VARIANT_CLASS_NAMES: Record<
  ToggleVariant,
  { frame: string; background: string }
> = {
  small: {
    frame: "w-fit grid-cols-[auto_auto] rounded-full p-0.5",
    background: "rounded-full",
  },
  medium: {
    frame: "w-fit grid-cols-[auto_auto] rounded-full p-px",
    background: "rounded-full",
  },
  wide: {
    frame: "grid-cols-2 gap-0.5 rounded-control border border-rule p-0.75",
    background: "rounded-control-inner",
  },
};

type ToggleOption = {
  label: string;
  /** 名前の右に添える件数で、null なら添えない。 */
  count: number | null;
};

type ToggleProps = {
  variant: ToggleVariant;
  /** 左から順に並べる 2 つの選択肢。 */
  options: [ToggleOption, ToggleOption];
  /** 2 つ目の選択肢を選んでいるか。 */
  isSecondSelected: boolean;
  /** 選んでいない側を押したときだけ、押した側が 2 つ目かを渡して呼ぶ。 */
  onChange: (isSecondSelected: boolean) => void;
};

/** 2 つの選択肢のボタンを枠に並べ、選んでいる側の下へ白い背景を滑らせる。 */
export default function Toggle({
  variant,
  options: [first, second],
  isSecondSelected,
  onChange,
}: ToggleProps) {
  const { frame, background } = VARIANT_CLASS_NAMES[variant];

  return (
    <div className={`relative isolate grid bg-fill font-body ${frame}`}>
      <ToggleBackground
        isSecondSelected={isSecondSelected}
        className={background}
      />
      <ToggleButton
        {...first}
        variant={variant}
        isSelected={!isSecondSelected}
        onPress={() => onChange(false)}
      />
      <ToggleButton
        {...second}
        variant={variant}
        isSelected={isSecondSelected}
        onPress={() => onChange(true)}
      />
    </div>
  );
}
