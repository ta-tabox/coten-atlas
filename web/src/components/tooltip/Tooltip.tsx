"use client";

/**
 * 要素にマウスを載せるかキーボードでフォーカスすると、載せた要素かフォーカスした要素の上に短い文字を出すツールチップの部品を置く。
 * 地図の代表点のツールチップは持たず、`SeriesTooltipOverlay` が持つ。
 * 見た目は `TooltipBubble`、出すまでの待ちは `useTooltipDelay` が持ち、どちらも地図の代表点のツールチップと共有する。
 *
 * ツールチップは `popover="manual"` で最前面に出すので、スクロールする枠に切り取られない。
 * 開いている `popover` の中の要素に付けても、開いている `popover` を閉じずに、`popover` の手前に出る。
 * ツールチップはポインタを受けないので、出ている間も、カーソルの形は下にある要素が決める。
 */

import {
  type FocusEvent,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import TooltipBubble from "@/components/tooltip/TooltipBubble";
import { useTooltipDelay } from "@/components/tooltip/use-tooltip-delay";
import { getTooltipLeft, getTooltipTop } from "@/lib/anchor/tooltip-position";

/** ツールチップを、付けた要素の上端か下端から離す距離（px）。 */
const GAP_PX = 6;

type TooltipProps = {
  /** スクリーンリーダーには伝えないので、`children` が同じ内容を文字で持つ。 */
  text: string;
  /** ツールチップを付ける要素を 1 つだけ渡す。 */
  children: ReactNode;
};

/** ツールチップ（`tooltip`）を、`anchor` の上に置き、上に収まらなければ下に置く。 */
function placeTooltip(tooltip: HTMLElement, anchor: Element): void {
  const rect = anchor.getBoundingClientRect();

  tooltip.style.left = `${getTooltipLeft(
    rect.left + rect.width / 2,
    tooltip.offsetWidth,
    { start: 0, end: window.innerWidth },
  )}px`;
  tooltip.style.top = `${getTooltipTop({
    pointY: rect.top + rect.height / 2,
    tooltipHeight: tooltip.offsetHeight,
    gap: rect.height / 2 + GAP_PX,
    clearance: { top: 0 },
    viewportHeight: window.innerHeight,
  })}px`;
}

/**
 * `children` をそのまま描き、マウスを載せるかキーボードでフォーカスしている間だけ `text` を重ねて出す。
 * 要素を押すか Esc を押すと、載せたままでも消す。
 * タッチでは出さない。
 */
export default function Tooltip({ text, children }: TooltipProps) {
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLSpanElement>(null);
  const tooltipRef = useRef<HTMLSpanElement>(null);
  const delay = useTooltipDelay();

  // 位置が決まる前のツールチップが一度描かれないよう、`useEffect` でなく `useLayoutEffect` で走らせる。
  useLayoutEffect(() => {
    const tooltip = tooltipRef.current;
    const anchor = wrapperRef.current?.firstElementChild ?? null;

    if (!isOpen || tooltip === null || anchor === null) {
      return;
    }

    tooltip.showPopover();
    placeTooltip(tooltip, anchor);
  }, [isOpen]);

  // `close` は描画のたびに作り直されるので、依存の配列を付けず、描画のたびに登録し直す。
  useEffect(() => {
    if (!isOpen) {
      return;
    }

    function closeOnEscape(event: KeyboardEvent): void {
      if (event.key === "Escape") {
        close();
      }
    }

    window.addEventListener("keydown", closeOnEscape);

    return () => window.removeEventListener("keydown", closeOnEscape);
  });

  /** タッチでは、押した後もツールチップが残るので始めない。 */
  function startHover(event: PointerEvent): void {
    if (event.pointerType !== "touch") {
      delay.start(() => setIsOpen(true));
    }
  }

  /** マウスで押して移ったフォーカスでは開かない。 */
  function openOnKeyboardFocus(event: FocusEvent): void {
    if (event.target.matches(":focus-visible")) {
      setIsOpen(true);
    }
  }

  function close(): void {
    delay.cancel();

    if (isOpen) {
      delay.markHidden();
    }

    setIsOpen(false);
  }

  return (
    // 付ける相手をボタンの中にも置けるよう、要素はすべて `span` にする。
    // biome-ignore lint/a11y/noStaticElementInteractions: 操作は `children` が持ち、この要素は `children` から伝播するイベントでツールチップを出し入れするだけにする。
    <span
      ref={wrapperRef}
      onPointerEnter={startHover}
      onPointerLeave={close}
      onPointerDown={close}
      onFocus={openOnKeyboardFocus}
      onBlur={close}
      className="contents"
    >
      {children}
      {isOpen && (
        <span
          ref={tooltipRef}
          popover="manual"
          aria-hidden="true"
          data-tooltip
          className="pointer-events-none inset-auto m-0 w-max bg-transparent"
        >
          <TooltipBubble>{text}</TooltipBubble>
        </span>
      )}
    </span>
  );
}
