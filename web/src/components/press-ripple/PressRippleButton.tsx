"use client";

/**
 * 押した位置から波が広がるボタンの部品を置く。
 * 地・枠・余白などの見た目は持たず、使う側が `className` で渡すか、`as` に `Button` を渡して決める。
 */

import type { ComponentProps, ElementType, MouseEvent } from "react";
import type Button from "@/components/button/Button";
import PressRipple from "@/components/press-ripple/PressRipple";
import { getRippleOrigin } from "@/components/press-ripple/ripple-origin";
import { usePressRipple } from "@/components/press-ripple/use-press-ripple";

type PressRippleButtonProps<T extends "button" | typeof Button> =
  ComponentProps<T> & {
    /** 波を付ける相手で、省くと見た目を持たない `<button>` になる。 */
    as?: T;
    /** 押したときに呼び、false を返したら波を出さない。 */
    onPress: (event: MouseEvent<HTMLButtonElement>) => boolean;
    /** 渡しても呼ばれないので、`onPress` を使う。 */
    onClick?: never;
  };

/**
 * `children` を入れたボタンを描き、押すと `onPress` を呼んで、true が返れば押した位置から波を出す。
 *
 * 波が出ている間は `data-rippling` が付くので、中の要素は `group-data-rippling:` で押した見た目を保てる（`className` に `group` も要る）。
 */
export default function PressRippleButton<
  T extends "button" | typeof Button = "button",
>({
  as,
  onPress,
  className = "",
  children,
  ...buttonProps
}: PressRippleButtonProps<T>) {
  const { origin, startRipple, clearRipple } = usePressRipple();
  const Component: ElementType = as ?? "button";

  function press(event: MouseEvent<HTMLButtonElement>): void {
    // `onPress` がボタンを動かしても波が押した位置から出るよう、呼ぶ前に中心を求める。
    const nextOrigin = getRippleOrigin(event);

    if (onPress(event)) {
      startRipple(nextOrigin);
    }
  }

  return (
    <Component
      type="button"
      {...buttonProps}
      onClick={press}
      data-rippling={origin !== null || undefined}
      className={`relative ${className}`}
    >
      {children}
      {/* ボタンの外へ広げた押せる範囲（`touch-area-y`）を切らないよう、波はボタンでなく専用の要素で切り取る。 */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]"
      >
        <PressRipple origin={origin} onEnd={clearRipple} />
      </span>
    </Component>
  );
}
