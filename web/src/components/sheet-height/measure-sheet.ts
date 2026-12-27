/**
 * 描いたシートの要素と、画面の大きさを、DOM から読む関数を置く。
 * 読んだ値から段ごとの高さを求める計算は `@/lib/sheet/sheet-height` が持つ。
 */

import type {
  MeasuredSheetHeights,
  SheetViewport,
} from "@/lib/sheet/sheet-height";

/** `peek` の段の高さを中身の `data-sheet-peek-end` の要素で決めるときに、その要素の下端の下に足す余白（px）。 */
const PEEK_END_GAP_PX = 12;

/** いまの画面の高さと、ルート要素の文字の大きさを読んで返す。 */
export function readSheetViewport(): SheetViewport {
  return {
    heightPx: window.innerHeight,
    rootFontSizePx: Number.parseFloat(
      getComputedStyle(document.documentElement).fontSize,
    ),
  };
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
 * `collapsed` の段は、取っ手の行（`handleRow`）とシートの枠線の高さにする。
 * `peek` の段は、中身に `data-sheet-peek-end` の要素があれば、その要素の下端に余白を足した高さにし、無ければ `collapsed` の段に `peekStageRows` の行を足した高さにする。
 */
export function measureSheetHeights({
  sheet,
  handleRow,
  peekStageRows,
}: {
  sheet: HTMLElement;
  handleRow: HTMLElement;
  /** `peek` の段で取っ手の下に見せる行で、描いていない行は null。 */
  peekStageRows: readonly (HTMLElement | null)[];
}): MeasuredSheetHeights {
  const borderPx = sheet.offsetHeight - sheet.clientHeight;
  const collapsed = handleRow.offsetHeight + borderPx;

  const peekEnd = sheet.querySelector("[data-sheet-peek-end]");
  const peek =
    peekEnd === null
      ? peekStageRows.reduce(
          (height, row) => height + (row?.offsetHeight ?? 0),
          collapsed,
        )
      : getHeightToBottom(sheet, peekEnd) + PEEK_END_GAP_PX;

  const contentEnd = sheet.querySelector("[data-sheet-content-end]");

  // 端数のまま渡すと、丸めの差で収まる中身に 1px のスクロールが残ることがあるので、切り上げる。
  const content =
    contentEnd === null
      ? null
      : Math.ceil(
          getHeightToBottom(sheet, contentEnd) + getGapBelowScroll(contentEnd),
        );

  return { collapsed, peek, content };
}
