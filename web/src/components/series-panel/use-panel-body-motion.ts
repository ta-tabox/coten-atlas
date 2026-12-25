"use client";

/**
 * 一覧パネルの中身が替わったときに、押したシリーズの行を、年表の選択中のシリーズのカードの位置まで滑らせるフックを置く。
 * 例: 年表の 5 行目を押すと、新しい年表のカードが 5 行目のあった位置から一番上へ動き、ほかの行は薄い色から現れる。
 * 年表の中で選択が移ったときは、`data-appear-on-select` を持つ要素だけを現し、並べる順のトグルや era の帯のように残る要素は動かさない。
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

/** 滑り終えたカードの中に、× が現れる時間（ミリ秒）。 */
const ACTION_APPEAR_MS = 150;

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

/** 年表の中で選択が移ると替わる要素（`data-appear-on-select`）のうち、`moving` の外にあるものを薄い色から現す。 */
function appearChanged(frame: Element, moving: readonly Element[]): void {
  for (const element of frame.querySelectorAll("[data-appear-on-select]")) {
    if (!moving.some((ancestor) => ancestor.contains(element))) {
      appear(element);
    }
  }
}

/**
 * 選択中のシリーズのカード（`card`）とその上端の横棒（`bar`）を、行を押した位置（`pressed`）から今の位置へ滑らせる。
 * 題名は見せたまま滑らせ、× だけを滑り終えてから現す。
 * 滑る間に押して選択が外れないよう、カードのボタンは滑り終えるまでポインタを受けない。
 */
function slideSelected(pressed: PressedRow, card: Element, bar: Element): void {
  const { x, y } = card.getBoundingClientRect();
  const from = `translate(${pressed.x - x}px, ${pressed.y - y}px)`;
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
      { transform: from, ...cover },
      { transform: "none", ...cover },
    ],
    timing,
  );
  bar.animate?.([{ transform: from }, { transform: "none" }], timing);
  card
    .querySelector("button")
    ?.animate?.([{ pointerEvents: "none" }, { pointerEvents: "none" }], {
      duration: REORDER_MS,
    });
  card
    .querySelector("[data-deselect-mark]")
    ?.animate?.([{ opacity: 0, offset: 0 }], {
      delay: REORDER_MS,
      duration: ACTION_APPEAR_MS,
      fill: "backwards",
    });
}

/**
 * 中身を囲む枠に付ける `frameRef` と `onClickCapture` を返し、`timelineSeriesId` が変わるたびに中身の動きを付ける。
 * `timelineSeriesId` は、年表を出している間は選択中のシリーズの id、一覧を出している間は null にする。
 * 中の行を押して選んだのでなければ（地図の点を押したときと、選択を外したとき）、カードを滑らせず、替わる中身を薄い色から現す。
 * 最初の描画と、動きを減らす設定（`prefers-reduced-motion`）の端末では動かさない。
 */
export function usePanelBodyMotion(timelineSeriesId: string | null): {
  frameRef: RefObject<HTMLDivElement | null>;
  onClickCapture: (event: MouseEvent<HTMLElement>) => void;
} {
  const frameRef = useRef<HTMLDivElement>(null);
  const lastTimelineSeriesId = useRef(timelineSeriesId);
  const pressedRow = useRef<PressedRow | null>(null);

  useLayoutEffect(() => {
    const frame = frameRef.current;
    const lastId = lastTimelineSeriesId.current;

    if (frame === null || lastId === timelineSeriesId) {
      return;
    }

    const pressed = pressedRow.current;

    lastTimelineSeriesId.current = timelineSeriesId;
    pressedRow.current = null;

    if (readReducedMotion()) {
      return;
    }

    const card = frame.querySelector("[data-selected-card]");
    const bar = frame.querySelector("[data-selected-bar]");
    const moving: Element[] = [];

    if (
      pressed?.seriesId === timelineSeriesId &&
      card !== null &&
      bar !== null
    ) {
      slideSelected(pressed, card, bar);
      moving.push(card, bar);
    }

    if (lastId === null || timelineSeriesId === null) {
      appearAround(frame, moving);

      return;
    }

    appearChanged(frame, moving);
  }, [timelineSeriesId]);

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
