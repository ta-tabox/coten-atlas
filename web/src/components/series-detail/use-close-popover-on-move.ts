"use client";

/**
 * 画面に固定した位置に開いた `popover` を、指す要素が動く前に閉じるフックを置く。
 * 開く操作と位置決めは持たず、使う側が持つ。
 * 外を押すか Esc で閉じるのは、`popover="auto"` を付けた要素に対してブラウザがする。
 */

import { type RefObject, useEffect } from "react";
import { getPointerAxis } from "@/lib/gesture/axis";

/** `isOpen` の間、`popoverRef` の要素を囲む枠がスクロールするか、押したまま縦に動かすか、画面の大きさが変わると、その要素を閉じる。 */
export function useClosePopoverOnMove(
  popoverRef: RefObject<HTMLElement | null>,
  isOpen: boolean,
): void {
  useEffect(() => {
    if (!isOpen) {
      return;
    }

    let pressed: { x: number; y: number } | null = null;

    const close = () => popoverRef.current?.hidePopover();

    /**
     * 開いた要素を中に持つ枠がスクロールしたら閉じる。
     * 地図の要素も、シートの高さが変わるとスクロールのイベントを出すので、外の枠のスクロールでは閉じない。
     */
    function closeOnScroll(event: Event): void {
      if ((event.target as Node).contains(popoverRef.current)) {
        close();
      }
    }

    /** 押した位置を覚える。 */
    function startPress(event: PointerEvent): void {
      pressed = { x: event.clientX, y: event.clientY };
    }

    /**
     * 押したまま縦に動かしたら閉じる。
     * シートを動かすドラッグではスクロールが起きず、開いた要素だけが元の位置に残る。
     */
    function closeOnVerticalMove(event: PointerEvent): void {
      if (pressed === null || event.buttons === 0) {
        return;
      }

      const axis = getPointerAxis({
        dx: event.clientX - pressed.x,
        dy: event.clientY - pressed.y,
      });

      if (axis === "vertical") {
        close();
      }
    }

    // 一覧のスクロールは window まで泡立たないので、capture で受ける。
    window.addEventListener("scroll", closeOnScroll, {
      capture: true,
      passive: true,
    });
    window.addEventListener("resize", close);
    window.addEventListener("pointerdown", startPress);
    window.addEventListener("pointermove", closeOnVerticalMove);

    return () => {
      window.removeEventListener("scroll", closeOnScroll, { capture: true });
      window.removeEventListener("resize", close);
      window.removeEventListener("pointerdown", startPress);
      window.removeEventListener("pointermove", closeOnVerticalMove);
    };
  }, [popoverRef, isOpen]);
}
