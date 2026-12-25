"use client";

/**
 * 要素にマウスを載せるかキーボードでフォーカスすると、載せた要素かフォーカスした要素の上に短い文字を出すツールチップの部品を置く。
 * 地図の代表点のツールチップは持たず、`SeriesTooltipOverlay` が持つ。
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
import { getTooltipLeft, getTooltipTop } from "@/lib/map/tooltip-position";

/** マウスを載せてから出すまでの時間（ms）で、通り過ぎただけの要素では出さない長さにする。 */
const HOVER_DELAY_MS = 100;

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
    topClearance: 0,
    viewportHeight: window.innerHeight,
  })}px`;
}

/**
 * `children` をそのまま描き、マウスを載せるかキーボードでフォーカスしている間だけ `text` を重ねて出す。
 * 要素を押すか Esc を押すと、載せたままでも消す。
 * タッチでは出さない。
 */
export default function Tooltip({ text, children }: TooltipProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const tooltipRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!isHovered) {
      return;
    }

    const timer = setTimeout(() => setIsOpen(true), HOVER_DELAY_MS);

    return () => clearTimeout(timer);
  }, [isHovered]);

  // 位置が決まる前のツールチップが一度描かれないよう、`useEffect` でなく `useLayoutEffect` で走らせる。
  useLayoutEffect(() => {
    const tooltip = tooltipRef.current;
    const anchor = wrapperRef.current?.firstElementChild ?? null;

    if (!isOpen || tooltip === null || anchor === null) {
      return;
    }

    const place = () => placeTooltip(tooltip, anchor);

    function closeOnEscape(event: KeyboardEvent): void {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }

    tooltip.showPopover();
    place();

    // フォーカスが移ると一覧がスクロールして要素が動くので、閉じずに要素を追う。
    // 一覧のスクロールのイベントは window へ伝播しないので、capture で受ける。
    window.addEventListener("scroll", place, { capture: true, passive: true });
    window.addEventListener("resize", place);
    window.addEventListener("keydown", closeOnEscape);

    return () => {
      window.removeEventListener("scroll", place, { capture: true });
      window.removeEventListener("resize", place);
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [isOpen]);

  /** タッチでは、押した後もツールチップが残るので始めない。 */
  function startHover(event: PointerEvent): void {
    if (event.pointerType !== "touch") {
      setIsHovered(true);
    }
  }

  /** マウスで押して移ったフォーカスでは開かない。 */
  function openOnKeyboardFocus(event: FocusEvent): void {
    if (event.target.matches(":focus-visible")) {
      setIsOpen(true);
    }
  }

  function close(): void {
    setIsHovered(false);
    setIsOpen(false);
  }

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: 操作は `children` が持ち、この要素は `children` から伝播するイベントでツールチップを出し入れするだけにする。
    <div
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
          className="pointer-events-none inset-auto m-0 w-max max-w-[calc(100vw-1rem)] rounded-control bg-ink px-3 py-1.5 font-body text-[0.8rem] text-paper"
        >
          {text}
        </span>
      )}
    </div>
  );
}
