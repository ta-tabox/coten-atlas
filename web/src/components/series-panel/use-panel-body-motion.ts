"use client";

/**
 * 一覧パネルの中身が替わったときに、押したシリーズの行を、年表の選択中のシリーズのカードの位置まで滑らせるフックを置く。
 * 例: 年表の 5 行目を押すと、新しい年表のカードが 5 行目のあった位置から一番上へ動き、ほかの要素は薄い色から現れる。
 * 何を中身にするかと、並べ替えたときの行の動きは持たない。
 */

import {
  type MouseEvent,
  type RefObject,
  useLayoutEffect,
  useRef,
} from "react";
import { readReducedMotion } from "@/components/motion/reduced-motion";
import { REORDER_MS } from "@/components/motion/use-reorder-motion";
import { EASE_TAP } from "@/lib/motion/tokens";

/** 押したシリーズの行と、押したときの画面の上での位置（px）。 */
type PressedRow = { seriesId: string; x: number; y: number };

/**
 * `element` を薄い色から、もとの透明度まで現す。
 * 終わりの透明度を書くと、普段は見えない要素（スクロールしたときだけ出す境界の線など）まで見えてしまう。
 */
function appear(element: Element): void {
  // jsdom の要素は `animate` を持たない。
  element.animate?.([{ opacity: 0, offset: 0 }], {
    duration: REORDER_MS,
    easing: EASE_TAP,
  });
}

/**
 * `frame` の中の要素のうち、`moving` とその祖先を除いたすべてを薄い色から現す。
 * 祖先を薄くすると、滑らせる要素まで薄くなる。
 */
function appearAround(frame: Element, moving: readonly Element[]): void {
  for (const child of frame.children) {
    if (moving.includes(child)) {
      continue;
    }

    if (moving.some((element) => child.contains(element))) {
      appearAround(child, moving);
    } else {
      appear(child);
    }
  }
}

/** 選択中のシリーズのカード（`card`）と横棒（`bar`）を、行を押した位置（`from`）から今の位置へ滑らせる。 */
function slideFrom(from: PressedRow, card: Element, bar: Element): void {
  const { x, y } = card.getBoundingClientRect();
  const before = `translate(${from.x - x}px, ${from.y - y}px)`;
  const timing = { duration: REORDER_MS, easing: EASE_TAP };
  // カードの地は透けているので、動く間だけ不透明な地に重ねて、通り過ぎる行の文字と重ねない。
  const cover = {
    zIndex: 2,
    backgroundColor: "var(--color-paper)",
    backgroundImage:
      "linear-gradient(var(--color-selected-fill), var(--color-selected-fill))",
  };

  card.animate?.(
    [
      { transform: before, ...cover },
      { transform: "none", ...cover },
    ],
    timing,
  );
  bar.animate?.([{ transform: before }, { transform: "none" }], timing);
}

/**
 * 中身を囲む枠に付ける `frameRef` と `onClickCapture` を返し、`bodyKey` が変わるたびに中身の動きを付ける。
 * `bodyKey` は、年表なら選択中のシリーズの id にし、中身を作り直す `key` にも同じ値を渡す。
 * 中の行を押して選んだのでなければ（地図の点を押したときと、選択を外したとき）、中身の全体を薄い色から現す。
 * 最初の描画と、動きを減らす設定（`prefers-reduced-motion`）の端末では動かさない。
 */
export function usePanelBodyMotion(bodyKey: string): {
  frameRef: RefObject<HTMLDivElement | null>;
  onClickCapture: (event: MouseEvent<HTMLElement>) => void;
} {
  const frameRef = useRef<HTMLDivElement>(null);
  const lastBodyKey = useRef(bodyKey);
  const pressedRow = useRef<PressedRow | null>(null);

  useLayoutEffect(() => {
    const frame = frameRef.current;

    if (frame === null || lastBodyKey.current === bodyKey) {
      return;
    }

    const pressed = pressedRow.current;

    lastBodyKey.current = bodyKey;
    pressedRow.current = null;

    if (readReducedMotion()) {
      return;
    }

    const card = frame.querySelector("[data-selected-card]");
    const bar = frame.querySelector("[data-selected-bar]");

    if (pressed?.seriesId !== bodyKey || card === null || bar === null) {
      appearAround(frame, []);

      return;
    }

    slideFrom(pressed, card, bar);
    appearAround(frame, [card, bar]);
  }, [bodyKey]);

  /** 押された行の位置を、中身が替わる前に覚える。 */
  function onClickCapture(event: MouseEvent<HTMLElement>): void {
    const row =
      event.target instanceof Element
        ? event.target.closest<HTMLElement>("[data-reorder-key]")
        : null;

    if (row === null) {
      return;
    }

    const { x, y } = row.getBoundingClientRect();

    pressedRow.current = { seriesId: row.dataset.reorderKey ?? "", x, y };
  }

  return { frameRef, onClickCapture };
}
