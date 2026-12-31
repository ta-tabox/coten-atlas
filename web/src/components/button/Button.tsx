/**
 * 画面の操作に使うボタンの、地・角・文字の色と大きさ・高さ・ホバーと押下の見た目を決める部品を置く。
 * どの操作にどの種類を使うかは `.claude/rules/design.md`「プロジェクト固有」が持つ。
 *
 * 押した位置から出る波は持たず、使う側が `PressRippleButton` の `as` にこの部品を渡して付ける。
 */

import type { ComponentProps } from "react";

/** 種類と状態ごとの、地と文字の色と、`deselect` だけが持つ枠の色。 */
const COLOR_CLASS_NAMES = {
  primary: "bg-action text-paper hover:opacity-90 active:opacity-80",
  deselect:
    "border border-selected-rule bg-selected/8 text-selected-text hover:border-selected/48 hover:bg-selected/14 hover:text-selected-text-hover focus-visible:border-selected/48 focus-visible:bg-selected/14 focus-visible:text-selected-text-hover active:bg-selected/20",
  secondary: "bg-fill hover:bg-ink/10 hover:text-ink active:bg-ink/14",
  secondaryActive:
    "bg-active/10 text-active hover:bg-active/15 active:bg-active/20",
  floating:
    "bg-paper text-ink hover:bg-paper-hover active:bg-paper-active disabled:cursor-default disabled:bg-paper disabled:text-ink/35",
  // 短く押しても地が見えるよう、押した瞬間だけは移り変わりを付けずに地を出す。
  tertiary: "text-action hover:bg-fill active:bg-ink/10 active:duration-0",
} as const;

/**
 * 大きさごとの、高さと横の余白と、文字と中のアイコンの大きさ。
 * アイコンの大きさは `:where` で詳細度を 0 にし、使う側がアイコンに付けた大きさを優先する。
 */
const SIZE_CLASS_NAMES = {
  small: "h-9 px-2.5 text-[0.8125rem] [:where(&_svg)]:size-4",
  medium: "h-10 px-4 text-[0.875rem]",
  icon: "size-9 [:where(&_svg)]:size-4.5",
  iconLarge: "size-11 [:where(&_svg)]:size-6.5",
} as const;

type ButtonBaseProps = Omit<ComponentProps<"button">, "type"> & {
  /** `icon` と `iconLarge` は、文字を出さずにアイコンだけを入れる円で、`icon` は `small` と同じ高さ、`iconLarge` は `medium` より高い。 */
  size: keyof typeof SIZE_CLASS_NAMES;
  /**
   * 1 枚の枠の中にほかのボタンと並べるとき true にし、角の丸みと影を付けない。
   * 角と影は、使う側が枠に付ける。
   */
  isGrouped?: boolean;
  /** 置く位置と、現れるときの動きと、中の要素が状態を読むための `group` だけを渡す。 */
  className?: string;
};

/**
 * ボタンの種類（`variant`）と、開いている・入っている状態（`isActive`）の組み合わせ。
 *
 * `isActive` で変わる見た目は画面読み上げソフトに伝わらないので、同じ状態を属性でも伝える。
 * 開閉するボタンは `aria-expanded`、入り切りするボタンは `aria-pressed` を渡す。
 * 開いている・入っている状態の見た目は副（`secondary`）のボタンにしか無いので、ほかの種類は `isActive` を受け付けない。
 */
type ButtonStateProps =
  | {
      /** 省くと `secondary`（副）になる。 */
      variant?: Exclude<keyof typeof COLOR_CLASS_NAMES, "secondaryActive">;
      isActive?: never;
    }
  | ({
      variant?: "secondary";
      /** 開いている・入っている間だけ true にし、見た目をその状態のものにする。 */
      isActive: boolean | undefined;
    } & (
      | { "aria-expanded": ComponentProps<"button">["aria-expanded"] }
      | { "aria-pressed": ComponentProps<"button">["aria-pressed"] }
    ));

type ButtonProps = ButtonBaseProps & ButtonStateProps;

/**
 * ボタンを描く。
 * 副と三つ目と選択解除のボタンの地は半透明なので、地図の上には `floating` を置くか、使う側が地の要素で包む。
 */
export default function Button({
  variant = "secondary",
  size,
  isActive = false,
  isGrouped = false,
  className = "",
  ...buttonProps
}: ButtonProps) {
  const color =
    variant === "secondary" && isActive ? "secondaryActive" : variant;
  const shadowClassName =
    variant === "floating" && !isGrouped ? "shadow-control" : "";
  // 枠が外側を切り取るので、並べるときのフォーカスの線は内側に描く。
  const shapeClassName = isGrouped
    ? "focus-visible:-outline-offset-2"
    : "rounded-full focus-visible:outline-offset-2";
  const isIconOnly = size === "icon" || size === "iconLarge";
  const textColorClassName = isIconOnly ? "text-ink-muted" : "text-ink";

  return (
    // 並べたボタンの押せる範囲が重ならないよう、左右は上下より狭く広げる。
    <button
      type="button"
      {...buttonProps}
      className={`relative inline-flex flex-none touch-area [--touch-area-x:0.1875rem] cursor-pointer items-center justify-center gap-1 font-body font-medium whitespace-nowrap transition-[color,background-color,border-color,opacity] duration-200 focus-visible:outline-2 focus-visible:outline-focus motion-reduce:transition-none ${shapeClassName} ${shadowClassName} ${SIZE_CLASS_NAMES[size]} ${COLOR_CLASS_NAMES[color]} ${color === "secondary" ? textColorClassName : ""} ${className}`}
    />
  );
}
