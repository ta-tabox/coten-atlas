"use client";

/**
 * 年代に注釈があることを常に示すボタンと、押すと最前面に重ねて開く注釈の吹き出しを描く部品を置く。
 *
 * 開閉はブラウザが持ち、`popovertarget` で吹き出しの id を指すボタンが開閉し、吹き出しか外を押すか Esc で閉じる。
 * 吹き出しは画面に固定した位置に出るので、行の高さも、囲むシートの高さも変えない。
 * 吹き出しが開閉する動きの CSS は、同じ動きをする `ListenLinksPopover` の隣の `ListenLinksPopover.css` が持つ。
 */

import {
  type FocusEvent,
  type ToggleEvent,
  useId,
  useRef,
  useState,
} from "react";
import CloseIcon from "@/components/icons/CloseIcon";
import InfoIcon from "@/components/icons/InfoIcon";
import { useClosePopoverOnMove } from "@/components/series-detail/use-close-popover-on-move";
import { getTooltipLeft } from "@/lib/anchor/tooltip-position";
import type { TimeRangeNoteValue } from "@/lib/schema/series";

/** 吹き出しの幅（px）。 */
const NOTE_WIDTH_PX = 304;

/**
 * 吹き出しの辺を、アイコンの端から離す距離（px）。
 * 辺から 8px ほど突き出す矢印の先が、アイコンに重ならないようにする。
 */
const ARROW_GAP_PX = 11;

/**
 * 年代の注釈（`note`）の文を吹き出しに持つ、地も枠も無いボタンを描く。
 * 年が不確かな注釈には「諸説あり」の文字とアイコンを、年の採り方の注釈にはアイコンだけを出す。
 */
export default function TimeRangeNote({ note }: { note: TimeRangeNoteValue }) {
  const isUncertain = note.kind === "uncertain";
  const noteId = useId();
  const iconRef = useRef<HTMLSpanElement>(null);
  const popoverRef = useRef<HTMLSpanElement>(null);
  const [isOpen, setIsOpen] = useState(false);

  useClosePopoverOnMove(popoverRef, isOpen);

  /** 開く直前に、吹き出しをアイコンの下へ、矢印がアイコンの中央を指すように置く。 */
  function placeBeforeOpen(event: ToggleEvent<HTMLSpanElement>): void {
    const icon = iconRef.current;

    if (event.newState !== "open" || icon === null) {
      return;
    }

    const popover = event.currentTarget;
    const rect = icon.getBoundingClientRect();
    const iconX = rect.left + rect.width / 2;
    const left = getTooltipLeft(iconX, NOTE_WIDTH_PX, {
      start: 0,
      end: document.documentElement.clientWidth,
    });

    // React の再描画を待つと、前に開いた位置で一度描かれるので、style を直に書く。
    popover.dataset.side = "below";
    popover.style.left = `${left}px`;
    popover.style.top = `${rect.bottom + ARROW_GAP_PX}px`;
    popover.style.setProperty("--arrow-left", `${iconX - left}px`);
  }

  /** 開いた吹き出しが画面の下端からはみ出していたら、アイコンの上へ置き直す。 */
  function placeAboveIfOverflowing(popover: HTMLSpanElement): void {
    const icon = iconRef.current;
    // 開く動きの途中は `scale` で縮んでいるので、高さと位置は変形の掛からない値で測る。
    const { offsetHeight, offsetTop } = popover;

    if (icon === null || offsetTop + offsetHeight <= window.innerHeight) {
      return;
    }

    const iconTop = icon.getBoundingClientRect().top;

    popover.dataset.side = "above";
    popover.style.top = `${iconTop - ARROW_GAP_PX - offsetHeight}px`;
  }

  /** 開閉を読み上げへ伝える状態を合わせ、開いたときは画面の下端からはみ出さない位置へ置き直す。 */
  function syncOpenState(event: ToggleEvent<HTMLSpanElement>): void {
    const nextIsOpen = event.newState === "open";

    if (nextIsOpen) {
      placeAboveIfOverflowing(event.currentTarget);
    }

    setIsOpen(nextIsOpen);
  }

  /** フォーカスが吹き出しの外の操作へ移ったら閉じ、その操作でシートが動いたときに吹き出しだけを残さない。 */
  function closeOnFocusLeave(event: FocusEvent): void {
    const popover = popoverRef.current;

    if (
      event.relatedTarget !== null &&
      popover?.contains(event.relatedTarget) === false
    ) {
      popover.hidePopover();
    }
  }

  return (
    <>
      {/*
        押せる範囲だけを上下へ広げ、同じ大きさの負の余白で行の高さを保つ。
        アイコンだけのボタンは左右にも広げ、`relative` で、隣の地名と重なる分もボタンが受ける。
      */}
      <button
        type="button"
        popoverTarget={noteId}
        aria-expanded={isOpen}
        aria-label={isUncertain ? undefined : "年代の説明"}
        onBlur={closeOnFocusLeave}
        className={`group relative -my-3 cursor-pointer py-3 whitespace-nowrap text-action outline-none ${isUncertain ? "pl-0.5" : "-mr-3 -ml-2 px-3"}`}
      >
        <span className="flex items-center gap-0.5 rounded-sm underline-offset-2 group-hover:underline group-focus-visible:outline-2 group-focus-visible:outline-focus">
          {isUncertain && <span className="text-[0.6875rem]">諸説あり</span>}
          <span ref={iconRef}>
            <InfoIcon className="size-3" />
          </span>
        </span>
      </button>
      <span
        ref={popoverRef}
        id={noteId}
        popover="auto"
        data-time-range-note
        onBeforeToggle={placeBeforeOpen}
        onToggle={syncOpenState}
        style={{ width: NOTE_WIDTH_PX }}
        className="group/note inset-auto m-0 origin-[var(--arrow-left)_0%] overflow-visible rounded-box border border-rule bg-paper px-3.5 py-2.5 font-body text-[0.8rem] leading-[1.65] text-ink shadow-md data-[side=above]:origin-[var(--arrow-left)_100%]"
      >
        <span className="flex gap-1.5">
          <span className="grow text-balance [word-break:auto-phrase]">
            {note.text}
          </span>
          {/*
            押せる範囲を `after` で吹き出しの全体へ広げ、どこを押しても閉じる。
            吹き出しは DOM ではシートの中にあるので、押下を止めないと、後ろのシートがタップかドラッグとして受けて動く。
          */}
          <button
            type="button"
            popoverTarget={noteId}
            popoverTargetAction="hide"
            aria-label="注釈を閉じる"
            onPointerDown={(event) => event.stopPropagation()}
            onBlur={closeOnFocusLeave}
            className="group -mt-0.5 -mr-1.5 flex-none cursor-pointer self-start outline-none after:absolute after:inset-0 after:rounded-box"
          >
            <span className="flex size-6 items-center justify-center rounded-full text-ink-muted transition-colors duration-200 group-hover:bg-fill group-hover:text-ink group-focus-visible:outline-2 group-focus-visible:outline-focus group-active:bg-ink/10 motion-reduce:transition-none">
              <CloseIcon className="size-3 transition-transform duration-200 ease-tap group-hover:rotate-90 motion-reduce:transition-none" />
            </span>
          </button>
        </span>
        {/* 矢印の大きさを変えるときは、`ARROW_GAP_PX` と、下の `left` の計算に使う矢印の半幅も合わせる。 */}
        <span
          aria-hidden="true"
          data-note-arrow
          className="absolute -top-1.5 left-[calc(var(--arrow-left)-0.375rem-1px)] size-3 rotate-45 border-t border-l border-rule bg-paper group-data-[side=above]/note:top-auto group-data-[side=above]/note:-bottom-1.5 group-data-[side=above]/note:border-t-0 group-data-[side=above]/note:border-l-0 group-data-[side=above]/note:border-r group-data-[side=above]/note:border-b"
        />
      </span>
    </>
  );
}
