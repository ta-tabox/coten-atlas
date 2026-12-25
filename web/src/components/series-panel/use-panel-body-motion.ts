"use client";

/**
 * 一覧パネルの中身が替わったときに、押したシリーズの行を、年表の選択中のシリーズのカードの位置まで滑らせるフックを置く。
 * 例: 年表の 5 行目を押すと、新しい年表のカードが 5 行目のあった位置から一番上へ動きながら上端の横棒を左右へ広げ、ほかの要素は薄い色から現れる。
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

/** 滑り終えたカードの中に、ボタンが現れる時間（ミリ秒）。 */
const ACTION_APPEAR_MS = 150;

/**
 * 押したシリーズの行の、押したときの画面の上での位置（px）と、行の両端から横棒の両端までの距離の、行の幅に対する割合。
 * 横棒の無い一覧の行では、行の中央の幅 0 の横棒とみなす。
 */
type PressedRow = {
  seriesId: string;
  x: number;
  y: number;
  barLeft: number;
  barRight: number;
};

/** 年表の中の、選択中のシリーズのカードと、その上端の横棒と、年の目盛り。 */
type SelectedElements = { card: Element; bar: Element; years: Element };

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

/**
 * 選択中のシリーズのカードを、行を押した位置（`pressed`）から今の位置へ滑らせる。
 * 滑る間に、カードの上端の横棒と年の目盛りを、押した行の横棒の範囲から左右へ同時に広げ、横棒の幅が年表の全体に当たることを示す。
 * カードの中のボタンは、滑る間に押されないよう、滑り終えてから現す。
 */
function slideSelected(
  pressed: PressedRow,
  { card, bar, years }: SelectedElements,
): void {
  const { x, y } = card.getBoundingClientRect();
  const from = `translate(${pressed.x - x}px, ${pressed.y - y}px)`;
  const narrow = `inset(0 ${pressed.barRight * 100}% 0 ${pressed.barLeft * 100}%)`;
  const wide = "inset(0 0% 0 0%)";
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
  bar.animate?.(
    [
      { transform: from, clipPath: narrow },
      { transform: "none", clipPath: wide },
    ],
    timing,
  );
  years.animate?.([{ clipPath: narrow }, { clipPath: wide }], timing);
  card
    .querySelector("button")
    ?.animate?.([{ opacity: 0, visibility: "hidden", offset: 0 }], {
      delay: REORDER_MS,
      duration: ACTION_APPEAR_MS,
      fill: "backwards",
    });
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
    const years = frame.querySelector("[data-timeline-years]");

    if (
      pressed?.seriesId !== bodyKey ||
      card === null ||
      bar === null ||
      years === null
    ) {
      appearAround(frame, []);

      return;
    }

    slideSelected(pressed, { card, bar, years });
    appearAround(frame, [card, bar, years]);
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

    const { x, y, left, right, width } = row.getBoundingClientRect();
    const bar = row
      .querySelector("[data-timeline-bar]")
      ?.getBoundingClientRect();

    pressedRow.current = {
      seriesId: row.dataset.reorderKey ?? "",
      x,
      y,
      barLeft: bar === undefined ? 0.5 : (bar.left - left) / width,
      barRight: bar === undefined ? 0.5 : (right - bar.right) / width,
    };
  }

  return { frameRef, onClickCapture };
}
