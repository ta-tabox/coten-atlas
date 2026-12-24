/**
 * シートの段ごとの高さを、描いた要素と画面の大きさから求める関数を置く。
 * 測った値を保つ state と、測り直すきっかけは持たず、`use-sheet-height.ts` が持つ。
 * DOM を読まない計算は `@/lib/map/sheet` が持つ。
 */

import {
  fitFullHeightPx,
  fullHeightPx,
  listHeightPx,
  SHEET_FULL_TOP_REM,
  SHEET_LIST_RATIO,
  SHEET_STAGE,
  type SheetStage,
} from "@/lib/map/sheet";

/**
 * 描いた要素を測った、シートの高さ（px）。
 * CSS の transition は `height: auto` から動かせないので、中身で決まる段の高さも数値で持つ。
 */
export type MeasuredHeights = {
  /** `closed` の段の高さ。 */
  closed: number;
  /** `era` の段の高さで、一覧と詳細のどちらのシートも中身で決まるので測る。 */
  era: number;
  /** 中身をすべて見せる高さで、`data-sheet-content-end` の要素を置かない一覧のシートでは null。 */
  content: number | null;
  /** シートを最も高く広げても中身が収まらず、縦のスクロールが要るか。 */
  isContentOverflowing: boolean;
};

/** `era` の段の高さを中身の `data-sheet-era-end` の要素で決めるときに、その要素の下端の下に足す余白（px）。 */
const ERA_END_GAP_PX = 12;

/** いまの画面の大きさで `full` の段が取れる、最も高いシートの高さ（px）を返す。 */
function getMaxFullHeight(): number {
  return fullHeightPx(
    window.innerHeight,
    Number.parseFloat(getComputedStyle(document.documentElement).fontSize),
  );
}

/**
 * `element` を囲む `data-sheet-scroll` の枠の下に、枠の親の要素が置く余白（px）を返す。
 * 枠か余白が無ければ 0 を返す。
 */
function getGapBelowScroll(element: Element): number {
  const parent = element.closest("[data-sheet-scroll]")?.parentElement;

  return parent
    ? Number.parseFloat(getComputedStyle(parent).paddingBottom) || 0
    : 0;
}

/**
 * `sheet` の上端から `element` の下端までの、中身をスクロールしていないときの高さ（px）を返す。
 * 中身をスクロールした後に測っても高さが縮まないよう、`element` を囲む `data-sheet-scroll` の枠がスクロールした分を足す。
 */
function getHeightToBottom(sheet: Element, element: Element): number {
  const scrolledPx = element.closest("[data-sheet-scroll]")?.scrollTop ?? 0;

  return (
    element.getBoundingClientRect().bottom -
    sheet.getBoundingClientRect().top +
    scrolledPx
  );
}

/**
 * 描いたシート（`sheet`）を測り、中身で決まる段の高さを返す。
 * `closed` の段は、取っ手の行（`handleRow`）とシートの枠線の高さにする。
 * `era` の段は、中身に `data-sheet-era-end` の要素があれば、その要素の下端に余白を足した高さにし、無ければ `closed` の段に `eraStageRows` の行を足した高さにする。
 */
export function measureSheetHeights({
  sheet,
  handleRow,
  eraStageRows,
}: {
  sheet: HTMLElement;
  handleRow: HTMLElement;
  /** `era` の段で取っ手の下に見せる行で、描いていない行は null。 */
  eraStageRows: readonly (HTMLElement | null)[];
}): MeasuredHeights {
  const borderPx = sheet.offsetHeight - sheet.clientHeight;
  const closed = handleRow.offsetHeight + borderPx;

  const eraEnd = sheet.querySelector("[data-sheet-era-end]");
  const era =
    eraEnd === null
      ? eraStageRows.reduce(
          (height, row) => height + (row?.offsetHeight ?? 0),
          closed,
        )
      : getHeightToBottom(sheet, eraEnd) + ERA_END_GAP_PX;

  const contentEnd = sheet.querySelector("[data-sheet-content-end]");

  // 端数のまま渡すと、丸めの差で収まる中身に 1px のスクロールが残ることがあるので、切り上げる。
  const content =
    contentEnd === null
      ? null
      : Math.ceil(
          getHeightToBottom(sheet, contentEnd) + getGapBelowScroll(contentEnd),
        );

  return {
    closed,
    era,
    content,
    isContentOverflowing: content !== null && content > getMaxFullHeight(),
  };
}

/**
 * `stage` の段のシートの高さ（px）を返す。
 * `list` の段は画面の高さから、`full` の段は画面の高さと、測っていれば中身の高さから求める。
 */
export function getTargetHeight(
  stage: SheetStage,
  measured: MeasuredHeights,
): number {
  if (stage === SHEET_STAGE.list) {
    return listHeightPx(window.innerHeight);
  }

  if (stage === SHEET_STAGE.full) {
    const maxPx = getMaxFullHeight();

    return measured.content === null
      ? maxPx
      : fitFullHeightPx({
          contentPx: measured.content,
          listPx: listHeightPx(window.innerHeight),
          maxPx,
        });
  }

  return stage === SHEET_STAGE.era ? measured.era : measured.closed;
}

/** `list` の段のシートの `height` に渡す値。 */
const LIST_HEIGHT_STYLE = `${SHEET_LIST_RATIO * 100}dvh`;

/** `full` の段のシートの `height` に渡す、最も高い値。 */
const MAX_FULL_HEIGHT_STYLE = `calc(100dvh - ${SHEET_FULL_TOP_REM}rem)`;

/**
 * シートの `height` に渡す値を返す。
 * `list` と `full` の段は、端末の画面の高さの変化に追従するよう `dvh` で渡す。
 */
export function getHeightStyle(
  stage: SheetStage,
  measured: MeasuredHeights,
): string {
  if (stage === SHEET_STAGE.list) {
    return LIST_HEIGHT_STYLE;
  }

  if (stage === SHEET_STAGE.full) {
    return measured.content === null
      ? MAX_FULL_HEIGHT_STYLE
      : `clamp(${LIST_HEIGHT_STYLE}, ${measured.content}px, ${MAX_FULL_HEIGHT_STYLE})`;
  }

  return `${getTargetHeight(stage, measured)}px`;
}
