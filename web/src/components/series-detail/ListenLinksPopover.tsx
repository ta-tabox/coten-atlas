"use client";

/**
 * エピソード 1 回の配信基盤のリンクの並びを、押した要素の右下の角に重ねて出す部品を置く。
 * リンクの並びそのものは持たず、`ListenLinks` が持つ。
 *
 * 並びは `popover="auto"` で最前面に出すので、一覧のスクロールの枠に切られず、後ろの行もずらさない。
 * 開閉はブラウザが持ち、`popovertarget` で並びの `id` を指すボタンが開き、外を押すか Esc で閉じる。
 * 位置は開く直前に `anchorRef` の要素の画面上の位置から決めるので、開いたまま画面のどこかがスクロールしたら、要素から離れる前に閉じる。
 * 要素の下に置くと画面の下端からはみ出すときは、要素の上に置く。
 */

import { type RefObject, type ToggleEvent, useEffect, useRef } from "react";
import ListenLinks from "@/components/series-detail/ListenLinks";
import { getPointerAxis } from "@/lib/gesture/axis";
import type { Episode } from "@/lib/schema/episode";

/**
 * 並びの上端を、`anchorRef` の要素の下端より上へずらす量（px）。
 * 並びの影が要素の下の罫線に掛かり、どの行に付いた並びかが離れて見えない。
 */
const OVERLAP_PX = 4;

type ListenLinksPopoverProps = {
  /** 開くボタンの `popovertarget` が指す id。 */
  id: string;
  episode: Pick<Episode, "links">;
  /** 並びの右上の角を、この要素の右下の角に合わせて開く。 */
  anchorRef: RefObject<HTMLElement | null>;
  /**
   * 開閉はブラウザが決め、この部品が `onOpenChange` で知らせた値を、親が持って渡す。
   * true の間は、画面のどこかがスクロールするか、押したまま縦に動かすか、画面の大きさが変わると並びを閉じる。
   */
  isOpen: boolean;
  /** 並びが開くと true、閉じると false で呼ぶ。 */
  onOpenChange: (isOpen: boolean) => void;
};

/** `episode` の配信基盤のリンクの並びを、閉じた状態の `popover` として描く。 */
export default function ListenLinksPopover({
  id,
  episode,
  anchorRef,
  isOpen,
  onOpenChange,
}: ListenLinksPopoverProps) {
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    let pressed: { x: number; y: number } | null = null;

    const close = () => popoverRef.current?.hidePopover();

    /** 押した位置を覚える。 */
    function startPress(event: PointerEvent): void {
      pressed = { x: event.clientX, y: event.clientY };
    }

    /**
     * 押したまま縦に動かしたら閉じる。
     * シートを動かすドラッグではスクロールが起きず、並びだけが元の位置に残る。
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
    window.addEventListener("scroll", close, { capture: true, passive: true });
    window.addEventListener("resize", close);
    window.addEventListener("pointerdown", startPress);
    window.addEventListener("pointermove", closeOnVerticalMove);

    return () => {
      window.removeEventListener("scroll", close, { capture: true });
      window.removeEventListener("resize", close);
      window.removeEventListener("pointerdown", startPress);
      window.removeEventListener("pointermove", closeOnVerticalMove);
    };
  }, [isOpen]);

  /** 開く直前に、並びを `anchorRef` の要素の右下の角へ置く。 */
  function placeBeforeOpen(event: ToggleEvent<HTMLDivElement>): void {
    const anchor = anchorRef.current;

    if (event.newState !== "open" || anchor === null) {
      return;
    }

    const rect = anchor.getBoundingClientRect();

    // React の再描画を待つと、前に開いた位置で一度描かれるので、style を直に書く。
    event.currentTarget.style.transformOrigin = "top right";
    event.currentTarget.style.top = `${rect.bottom - OVERLAP_PX}px`;
    event.currentTarget.style.right = `${window.innerWidth - rect.right}px`;
  }

  /** 開いた並びが画面の下端からはみ出していたら、`anchorRef` の要素の右上の角の上へ置き直す。 */
  function placeAboveIfOverflowing(popover: HTMLDivElement): void {
    const anchor = anchorRef.current;
    // 開く動きの途中は `scale` で縮んでいるので、高さは変形の掛からない `offsetHeight` で測る。
    const popoverHeight = popover.offsetHeight;

    if (
      anchor === null ||
      popover.getBoundingClientRect().top + popoverHeight <= window.innerHeight
    ) {
      return;
    }

    const anchorTop = anchor.getBoundingClientRect().top;

    popover.style.transformOrigin = "bottom right";

    // 行の上にも並びの高さ分の余白が無い低い画面では、上端を画面の上端に揃え、並びを画面の外へ出さない。
    popover.style.top = `${Math.max(0, anchorTop - popoverHeight + OVERLAP_PX)}px`;
  }

  /** 並びが開いた・閉じたことを `onOpenChange` で親へ知らせ、開いたときは画面の下端からはみ出さない位置へ置き直す。 */
  function notifyOpenChange(event: ToggleEvent<HTMLDivElement>): void {
    const nextIsOpen = event.newState === "open";

    if (nextIsOpen) {
      placeAboveIfOverflowing(event.currentTarget);
    }

    onOpenChange(nextIsOpen);
  }

  return (
    <div
      ref={popoverRef}
      id={id}
      popover="auto"
      data-listen-popover
      onBeforeToggle={placeBeforeOpen}
      onToggle={notifyOpenChange}
      className="inset-auto m-0 overflow-visible rounded-box border border-rule bg-paper p-2 shadow-md"
    >
      <ListenLinks episode={episode} />
    </div>
  );
}
