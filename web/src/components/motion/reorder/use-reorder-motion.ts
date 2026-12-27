"use client";

/**
 * 並びの要素が入れ替わったときに、各要素を前の位置から今の位置へ滑らせて動かすフックを置く。
 * どの順に並べるかは持たず、並びを描く部品が決める。
 *
 * 動かす要素は、並びの要素の直下の子で `data-reorder-key` を持つものに限る。
 * 位置は並びの中の `offsetLeft`・`offsetTop` で比べるので、並びをスクロールしても動かない。
 * 新しく並びに入った要素は薄い色から現れ、並びから出た要素はそのまま消える。
 * 滑らせる要素を一つ（`focusKey`）に絞ると、ほかの位置が変わった要素は滑らせずに今の位置で薄い色から現れ、滑る要素がほかの要素と重なって読めなくなるのを避ける。
 */

import { type RefObject, useLayoutEffect, useRef } from "react";
import { readReducedMotion } from "@/components/motion/reduced-motion";
import { EASE_TAP, MOTION_TOKENS } from "@/lib/motion/tokens";

/**
 * 並びの行を見分ける値を持つ属性の名前。
 * 行に付ける `ReorderListItem` と、行を探すこのモジュールの関数が、同じ名前を使う。
 */
export const REORDER_KEY_ATTRIBUTE = "data-reorder-key";

/** 並び替えで要素が動く時間（ミリ秒）。 */
export const REORDER_MS = MOTION_TOKENS["duration-reorder"];

/** 並びの中での要素の位置（px）。 */
type Offset = { x: number; y: number };

/**
 * 並びの要素 1 件の動き。
 * 前の描画に無かった要素は `appear`、位置が変わった要素は前の位置からの差（`dx`・`dy`）を持つ `move`。
 */
export type ReorderMove =
  | { key: string; kind: "appear" }
  | { key: string; kind: "move"; dx: number; dy: number };

/**
 * 前の描画の位置（`previous`）と今の描画の位置（`current`）から、今の描画の要素ごとの動きを返す。
 * 位置が変わらない要素は含めない。
 * `focusKey` を渡すと、位置が変わった要素のうち `focusKey` の要素だけを `move` にし、ほかは `appear` にする。
 */
export function getReorderMoves(
  previous: ReadonlyMap<string, Offset>,
  current: ReadonlyMap<string, Offset>,
  focusKey: string | null = null,
): ReorderMove[] {
  return [...current].flatMap(([key, { x, y }]): ReorderMove[] => {
    const before = previous.get(key);

    if (before === undefined) {
      return [{ key, kind: "appear" }];
    }

    const dx = before.x - x;
    const dy = before.y - y;

    if (dx === 0 && dy === 0) {
      return [];
    }

    if (focusKey !== null && key !== focusKey) {
      return [{ key, kind: "appear" }];
    }

    return [{ key, kind: "move", dx, dy }];
  });
}

/**
 * 並びの直下の要素（`element`）の位置を、並び（`list`）の左上からの差（px）で返す。
 *
 * 並びが `position` を持たなければ、`offsetLeft`・`offsetTop` は並びより外の祖先からの位置になるので、並びの位置との差を取る。
 * そうしないと、シートの中で並びより上の要素の高さが変わっただけで、全要素が動いたと判定される。
 */
export function getOffsetInList(
  element: { offsetLeft: number; offsetTop: number; offsetParent: unknown },
  list: { offsetLeft: number; offsetTop: number },
): Offset {
  if (element.offsetParent === list) {
    return { x: element.offsetLeft, y: element.offsetTop };
  }

  return {
    x: element.offsetLeft - list.offsetLeft,
    y: element.offsetTop - list.offsetTop,
  };
}

/** 並び（`list`）の直下の `data-reorder-key` を持つ要素を、鍵から要素と位置への表にして返す。 */
function getItems(
  list: HTMLElement,
): Map<string, { element: HTMLElement; offset: Offset }> {
  const items = [...list.children].filter(
    (child): child is HTMLElement =>
      child instanceof HTMLElement && child.hasAttribute(REORDER_KEY_ATTRIBUTE),
  );

  return new Map(
    items.map((element) => [
      element.getAttribute(REORDER_KEY_ATTRIBUTE) ?? "",
      { element, offset: getOffsetInList(element, list) },
    ]),
  );
}

/**
 * 要素（`target`）を含む並びの行を探し、行と行を見分ける値を返す。
 * 押された要素から、どの行が押されたかを並びの外の部品が知るのに使う。
 * 並びの行の中に無ければ null。
 */
export function findReorderItem(
  target: Element,
): { element: HTMLElement; itemKey: string } | null {
  const element = target.closest<HTMLElement>(`[${REORDER_KEY_ATTRIBUTE}]`);

  if (element === null) {
    return null;
  }

  return {
    element,
    itemKey: element.getAttribute(REORDER_KEY_ATTRIBUTE) ?? "",
  };
}

/**
 * 要素（`element`）を、前の位置からの差（`dx`・`dy`）だけずらした位置から今の位置へ滑らせる。
 * `isFocused` なら、滑る間だけほかの要素より手前に、地の色で塗って描き、下の要素の文字と重ねない。
 */
function slide(
  element: HTMLElement,
  { dx, dy }: { dx: number; dy: number },
  isFocused: boolean,
): void {
  if (isFocused) {
    element.style.position = "relative";
    element.style.zIndex = "1";
    element.style.backgroundColor = "var(--color-paper)";
  }

  const animation = element.animate(
    [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }],
    { duration: REORDER_MS, easing: EASE_TAP },
  );

  if (isFocused) {
    const restore = () => {
      element.style.removeProperty("position");
      element.style.removeProperty("z-index");
      element.style.removeProperty("background-color");
    };

    // 次の並び替えで動きが打ち切られたときも、手前に描く指定を戻す。
    animation.onfinish = restore;
    animation.oncancel = restore;
  }
}

/**
 * 並びの要素に付ける ref を返し、描画のたびに前の描画からの要素の位置の変化を動きにする。
 * `focusKey` を渡すと、その要素だけを滑らせ、ほかの要素より手前に描く。
 * 最初の描画と、動きを減らす設定（`prefers-reduced-motion`）の端末では動かさない。
 */
export function useReorderMotion<T extends HTMLElement>(
  focusKey: string | null = null,
): RefObject<T | null> {
  const listRef = useRef<T>(null);
  const lastOffsets = useRef<ReadonlyMap<string, Offset>>(new Map());

  // 描画の後、画面に出る前に位置を測り、前の位置へ戻してから動かすので、`useEffect` でなく `useLayoutEffect` で走らせる。
  useLayoutEffect(() => {
    const list = listRef.current;

    // 非表示の祖先を持つ間は、どの要素の位置も 0 と測られる。
    // そこで測った位置を残すと、表示に戻った描画で全要素が動いたと判定され、開いた一覧の中身が一斉に動くので、位置を測らない。
    if (list === null || list.offsetParent === null) {
      return;
    }

    const items = getItems(list);
    const current = new Map(
      [...items].map(([key, { offset }]) => [key, offset]),
    );
    const previous = lastOffsets.current;

    lastOffsets.current = current;

    if (previous.size === 0 || readReducedMotion()) {
      return;
    }

    for (const move of getReorderMoves(previous, current, focusKey)) {
      const element = items.get(move.key)?.element;

      // jsdom の要素は `animate` を持たない。
      if (element?.animate === undefined) {
        continue;
      }

      if (move.kind === "appear") {
        element.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: REORDER_MS,
          easing: EASE_TAP,
        });
        continue;
      }

      slide(element, move, move.key === focusKey);
    }
  });

  return listRef;
}
