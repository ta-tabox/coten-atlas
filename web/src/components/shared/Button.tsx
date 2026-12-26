/**
 * 画面の操作に使うボタンの、地・角・文字の色と大きさ・高さ・ホバーと押下の見た目を決める部品を置く。
 * どの操作にどの種類を使うかは `.claude/rules/design.md`「プロジェクト固有」が持つ。
 *
 * 押した位置から出る波は持たず、使う側が `PressRipple` を `children` に入れる。
 */

import type { ComponentProps } from "react";

/** 種類と状態ごとの、地と文字の色と、`deselect` だけが持つ枠の色。 */
const COLOR_CLASS_NAMES = {
  primary: "bg-point text-paper hover:opacity-90 active:opacity-80",
  deselect:
    "border border-selected-rule bg-selected/8 text-selected-text hover:border-selected/48 hover:bg-selected/14 hover:text-selected-text-hover focus-visible:border-selected/48 focus-visible:bg-selected/14 focus-visible:text-selected-text-hover active:bg-selected/20",
  secondary: "bg-fill hover:bg-ink/10 hover:text-ink active:bg-ink/14",
  secondaryActive:
    "bg-point/10 text-point hover:bg-point/15 active:bg-point/20",
  floating:
    "bg-paper text-ink shadow-sm hover:bg-paper-hover active:bg-paper-active disabled:cursor-default disabled:bg-paper disabled:text-ink/35",
  // 影と角は、並べたボタンを囲む枠が持つ。
  floatingCell:
    "bg-paper text-ink hover:bg-paper-hover active:bg-paper-active disabled:cursor-default disabled:bg-paper disabled:text-ink/35",
  // 短く押しても地が見えるよう、押した瞬間だけは移り変わりを付けずに地を出す。
  tertiary: "text-link hover:bg-fill active:bg-ink/10 active:duration-0",
} as const;

/** 大きさごとの、高さと横の余白と文字の大きさと、角の丸みと、フォーカスの線を描く位置。 */
const SIZE_CLASS_NAMES = {
  small:
    "h-7.5 rounded-full px-2.5 text-[0.75rem] focus-visible:outline-offset-2",
  medium:
    "h-9 rounded-full px-4 text-[0.875rem] focus-visible:outline-offset-2",
  icon: "size-7.5 rounded-full focus-visible:outline-offset-2",
  iconLarge: "size-10 rounded-full focus-visible:outline-offset-2",
  // 囲む枠が外側を切り取るので、フォーカスの線は内側に描く。
  cell: "size-7.5 focus-visible:-outline-offset-2",
} as const;

type ButtonProps = Omit<ComponentProps<"button">, "type"> & {
  /** 省くと `secondary`（副）になる。 */
  variant?: Exclude<keyof typeof COLOR_CLASS_NAMES, "secondaryActive">;
  /**
   * `icon` と `iconLarge` は、文字を出さずにアイコンだけを入れる円で、`icon` は `small` と同じ高さにする。
   * `cell` は、1 枚の枠の中に並べる、アイコンだけを入れる四角。
   */
  size: keyof typeof SIZE_CLASS_NAMES;
  /**
   * 副のボタンが開閉や入り切りを切り替えるとき、開いている・入っている間だけ true にし、地と文字を青にする。
   * 読み上げには伝わらないので、`aria-expanded` か `aria-pressed` も渡す。
   */
  isActive?: boolean;
  /** 置く位置と、現れるときの動きと、`PressRipple` を入れるための指定だけを渡す。 */
  className?: string;
};

/**
 * ボタンを描く。
 * 副と三つ目と選択解除のボタンの地は半透明なので、地図の上には `floating` を置くか、使う側が地の要素で包む。
 */
export default function Button({
  variant = "secondary",
  size,
  isActive = false,
  className = "",
  ...buttonProps
}: ButtonProps) {
  const color =
    variant === "secondary" && isActive ? "secondaryActive" : variant;
  const textColorClassName = size === "icon" ? "text-ink-muted" : "text-ink";

  return (
    <button
      type="button"
      {...buttonProps}
      className={`inline-flex flex-none cursor-pointer items-center justify-center gap-1 font-body font-medium whitespace-nowrap transition-[color,background-color,border-color,opacity] duration-200 focus-visible:outline-2 focus-visible:outline-point motion-reduce:transition-none ${SIZE_CLASS_NAMES[size]} ${COLOR_CLASS_NAMES[color]} ${color === "secondary" ? textColorClassName : ""} ${className}`}
    />
  );
}
