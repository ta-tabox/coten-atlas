"use client";

/**
 * シートの上の指とマウスの押下を、シートを指に付けて動かすドラッグと、段を移すタップに分けて受けるフックを置く。
 * 段ごとのシートの高さと、離した後にどの段へ移すかの計算は持たず、高さは呼び出し側の `getStops`、行き先は `@/lib/map/sheet` が持つ。
 *
 * 押した指が最初に `TAP_SLOP_PX` を超えて動いた向きで、シートを動かすか、中身の操作に任せるかを一度だけ決める。
 * 横なら中身（タグの帯のスクロール・era スライダー）に任せ、縦ならシートを動かす。
 * ただし `full` の段では、中身が先頭までスクロールしているときの下向きの動きだけをシートの移動に使い、それ以外は中身のスクロールに任せる。
 * ドラッグの間の高さは React の描画を通さずシートの `style.height` へ直に書き、離したときに行き先の段の高さへ書き戻してから `onStageChange` を呼ぶ。
 */

import {
  type PointerEvent as ReactPointerEvent,
  type RefObject,
  useEffect,
  useRef,
} from "react";
import {
  getBodyTapStage,
  getDragHeightPx,
  getHandleTapStage,
  getReleaseStage,
  SHEET_STAGE,
  type SheetStage,
  type SheetStop,
} from "@/lib/map/sheet";

/** 押した位置からこの距離（px）を超えて動いたら、タップでなく動かす操作として扱い、動いた向きを決める。 */
const TAP_SLOP_PX = 6;

/** 離したときの速さを、離す前のこの時間（ms）の間の動きから求める。 */
const VELOCITY_WINDOW_MS = 100;

/**
 * タップしても段を移さない要素。
 * 押せる要素と、横へ動かす部品（`data-sheet-horizontal`）の上のタップは、その要素の操作に任せる。
 */
const INTERACTIVE_SELECTOR =
  'a, button, input, select, textarea, label, summary, [role="button"], [role="slider"], [role="tab"], [data-sheet-horizontal]';

/** ドラッグの間に記録する、シートの高さ（px）と、その高さにした時刻（`performance.now()`、ms）。 */
type DragSample = { heightPx: number; time: number };

/**
 * 押してから離すまでの間に覚えておく値。
 * `mode` は、動いた向きが決まるまで `pending`、シートを動かすなら `drag`、中身の操作に任せるなら `ignored` になる。
 */
type Press = {
  pointerId: number;
  startX: number;
  startY: number;
  startHeightPx: number;
  target: Element;
  mode: "pending" | "drag" | "ignored";
  samples: DragSample[];
};

type UseSheetDragArgs = {
  sheetRef: RefObject<HTMLElement | null>;
  handleRowRef: RefObject<HTMLElement | null>;
  handleButtonRef: RefObject<HTMLElement | null>;
  stage: SheetStage;
  /** シートが取る段と、各段のシートの高さ（px）を、低い順に返す。 */
  getStops: () => readonly SheetStop[];
  /** `stage` の段のシートの `height` に渡す値を返す。 */
  getHeightStyle: (stage: SheetStage) => string;
  onStageChange: (stage: SheetStage) => void;
};

/**
 * `target` から `sheet` までの祖先のうち、縦にスクロールできる最も近い要素が先頭までスクロールしているかを返す。
 * スクロールできる要素が無ければ true を返す。
 */
function isScrolledToTop(target: Element, sheet: Element): boolean {
  for (
    let element: Element | null = target;
    element !== null && element !== sheet;
    element = element.parentElement
  ) {
    const { overflowY } = getComputedStyle(element);
    const isScrollable =
      (overflowY === "auto" || overflowY === "scroll") &&
      element.scrollHeight > element.clientHeight;

    if (isScrollable) {
      return element.scrollTop <= 0;
    }
  }

  return true;
}

/**
 * ドラッグの記録（`samples`）の最初と最後の差から、離したときの速さ（px/ms、上向きが正）を返す。
 * 記録が 2 つに満たないか、時刻が同じなら 0 を返す。
 */
function getVelocity(samples: readonly DragSample[]): number {
  if (samples.length < 2) {
    return 0;
  }

  const first = samples[0];
  const last = samples[samples.length - 1];
  const elapsed = last.time - first.time;

  return elapsed > 0 ? (last.heightPx - first.heightPx) / elapsed : 0;
}

/**
 * シートの `aside` に渡す、押下のハンドラを返す。
 * 縦のドラッグはシートを指に付けて動かし、離した位置と速さで段を選ぶ。
 * 動かずに離したタップは、取っ手の上なら `getHandleTapStage`、押せる要素でない中身の上なら `getBodyTapStage` の段へ移す。
 */
export function useSheetDrag({
  sheetRef,
  handleRowRef,
  handleButtonRef,
  stage,
  getStops,
  getHeightStyle,
  onStageChange,
}: UseSheetDragArgs) {
  const press = useRef<Press | null>(null);
  const stopListening = useRef<(() => void) | null>(null);

  useEffect(() => () => stopListening.current?.(), []);

  // ブラウザがドラッグをスクロールに使い始めると pointercancel が届いて指を追えなくなるので、シートを動かしている間の touchmove の既定の動作を止める。
  // React の onTouchMove は passive で登録されて preventDefault が効かないので、要素へ直に登録する。
  useEffect(() => {
    const sheet = sheetRef.current;

    if (sheet === null) {
      return;
    }

    function preventScrollWhileDragging(event: TouchEvent): void {
      if (press.current?.mode === "drag") {
        event.preventDefault();
      }
    }

    sheet.addEventListener("touchmove", preventScrollWhileDragging, {
      passive: false,
    });

    return () =>
      sheet.removeEventListener("touchmove", preventScrollWhileDragging);
  }, [sheetRef]);

  /**
   * 主ボタン・指・ペンでシートを押したら、そのポインタを追い始める。
   * 取っ手から上へ動かすと、ポインタをシートで捕まえる前に指がシートの外へ出るので、離すまでの動きは `window` で受ける。
   */
  function onPointerDown(event: ReactPointerEvent<HTMLElement>): void {
    const sheet = sheetRef.current;

    if (!event.isPrimary || event.button !== 0 || sheet === null) {
      return;
    }

    stopListening.current?.();
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerCancel);
    stopListening.current = () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerCancel);
      stopListening.current = null;
    };

    press.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startHeightPx: sheet.getBoundingClientRect().height,
      target: event.target as Element,
      mode: "pending",
      samples: [],
    };
  }

  /**
   * 押しているポインタが最初に動いた向きでシートを動かすかを決め、動かすならシートの高さを指の位置に合わせる。
   * シートを動かすと決めたら、ポインタをシートで捕まえ、押した要素へ click を届けない。
   */
  function onPointerMove(event: PointerEvent): void {
    const state = press.current;
    const sheet = sheetRef.current;

    if (
      state === null ||
      sheet === null ||
      event.pointerId !== state.pointerId
    ) {
      return;
    }

    if (state.mode === "pending") {
      state.mode = getDragMode(state, event, sheet);

      if (state.mode !== "drag") {
        return;
      }

      sheet.setPointerCapture(event.pointerId);
      sheet.dataset.dragging = "true";
    }

    if (state.mode !== "drag") {
      return;
    }

    const stops = getStops();
    const heightPx = getDragHeightPx(
      state.startHeightPx + state.startY - event.clientY,
      stops[0].heightPx,
      stops[stops.length - 1].heightPx,
    );

    const time = performance.now();

    sheet.style.height = `${heightPx}px`;
    state.samples = [
      ...state.samples.filter(
        (sample) => time - sample.time <= VELOCITY_WINDOW_MS,
      ),
      { heightPx, time },
    ];
  }

  /**
   * 押した指の動き（`event`）が、シートを動かす操作（`drag`）か、中身の操作に任せるもの（`ignored`）か、まだ決まらない（`pending`）かを返す。
   * `full` の段では、中身が先頭までスクロールしていて指が下へ動いたときだけ `drag` にする。
   */
  function getDragMode(
    state: Press,
    event: PointerEvent,
    sheet: HTMLElement,
  ): Press["mode"] {
    const dx = event.clientX - state.startX;
    const dy = event.clientY - state.startY;

    if (Math.max(Math.abs(dx), Math.abs(dy)) <= TAP_SLOP_PX) {
      return "pending";
    }

    if (Math.abs(dx) > Math.abs(dy)) {
      return "ignored";
    }

    if (stage !== SHEET_STAGE.full) {
      return "drag";
    }

    return dy > 0 && isScrolledToTop(state.target, sheet) ? "drag" : "ignored";
  }

  /** シートを動かしていたら、離した位置と速さ（`velocityPxPerMs`）から選んだ段へシートを移す。 */
  function release(velocityPxPerMs: number): void {
    const sheet = sheetRef.current;

    if (sheet === null) {
      return;
    }

    const next = getReleaseStage({
      stops: getStops(),
      heightPx: sheet.getBoundingClientRect().height,
      velocityPxPerMs,
    });

    // 段が変わらないと React は `height` を書き直さないので、ドラッグで直に書いた高さを、ここで段の高さへ戻す。
    delete sheet.dataset.dragging;
    sheet.style.height = getHeightStyle(next);
    onStageChange(next);
  }

  /** 動かさずに離したタップの段の移り方を、押した要素（`target`）から決めて返す。 */
  function tap(target: Element): void {
    const interactive = target.closest(INTERACTIVE_SELECTOR);
    const isHandle =
      interactive === handleButtonRef.current ||
      (interactive === null && handleRowRef.current?.contains(target) === true);

    if (isHandle) {
      onStageChange(getHandleTapStage(stage));

      return;
    }

    if (interactive !== null) {
      return;
    }

    const next = getBodyTapStage(stage);

    if (next !== stage) {
      onStageChange(next);
    }
  }

  /** 押しているポインタが離れたら、動かしていればシートを段へ移し、動かしていなければタップとして扱う。 */
  function onPointerUp(event: PointerEvent): void {
    const state = press.current;

    if (state === null || event.pointerId !== state.pointerId) {
      return;
    }

    press.current = null;
    stopListening.current?.();

    if (state.mode === "drag") {
      release(getVelocity(state.samples));

      return;
    }

    if (state.mode === "pending") {
      tap(state.target);
    }
  }

  /** ブラウザがポインタの追跡を打ち切ったら、動かしていたシートを離した位置に最も近い段へ移す。 */
  function onPointerCancel(event: PointerEvent): void {
    const state = press.current;

    if (state === null || event.pointerId !== state.pointerId) {
      return;
    }

    press.current = null;
    stopListening.current?.();

    if (state.mode === "drag") {
      release(0);
    }
  }

  return { onPointerDown };
}
