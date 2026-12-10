/**
 * 一覧パネルや詳細カードを閉じる、× のアイコンのボタンを描く部品を置く。
 * 閉じた後の処理は持たず、`onClick` を受ける側が決める。
 *
 * × は、ボタンにマウスを載せると 90° 回る。
 * 回転の中心がずれないよう、文字の × でなく、描画の中心が箱の中心に来る `CloseIcon` を回す。
 */

import CloseIcon from "@/components/icons/CloseIcon";

type CloseButtonProps = {
  /** 画面に文字を出さないので、読み上げの名前になる文。 */
  label: string;
  onClick: () => void;
  /** 渡すと、閉じる対象が開いていることを `aria-expanded` で伝える。 */
  isExpanded?: boolean;
};

/** × のアイコンを、押すと `onClick` を呼ぶボタンで描く。 */
export default function CloseButton({
  label,
  onClick,
  isExpanded,
}: CloseButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-expanded={isExpanded}
      className="group -mr-1.5 grid size-7 flex-none cursor-pointer place-items-center rounded-control text-ink-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-point"
    >
      <CloseIcon className="size-5 transition-transform duration-200 ease-tap group-hover:rotate-90 motion-reduce:transition-none" />
    </button>
  );
}
