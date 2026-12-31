/**
 * スマホの幅のシートの、段ごとの高さを、測った値と画面の大きさから求める計算を置く。
 * DOM は読まず、測った値と画面の大きさは `@/components/sheet-height/measure-sheet` が読んで渡す。
 */

import { SHEET_STAGE, type SheetStage } from "@/lib/sheet/sheet";

/**
 * `half` の段のシートの高さ。
 * 画面の高さ（`dvh`）の `minRatio` 倍にし、`contentRem` より低くなる画面では、`maxRatio` 倍を超えない範囲で `contentRem` まで高くする。
 *
 * `contentRem` は、開いたタグの列が画面の下へはみ出さないよう、era スライダーとタグの列を足した高さより高くする。
 */
const SHEET_HALF = { minRatio: 0.5, contentRem: 23, maxRatio: 0.6 } as const;

/**
 * `expanded` の段で、画面の上端に残す高さ（rem）。
 * 上端のヘッダー（`--spacing-header`）と、その下に出る出典表記が、シートに隠れない高さにする。
 */
const SHEET_EXPANDED_TOP_REM = 5.5;

/** シートの高さを決める、画面の高さとルート要素の文字の大きさ（どちらも px）。 */
export type SheetViewport = { heightPx: number; rootFontSizePx: number };

/**
 * 描いた要素を測った、シートの高さ（px）。
 * CSS の transition は `height: auto` から動かせないので、中身で決まる段の高さも数値で持つ。
 */
export type MeasuredSheetHeights = {
  /** `collapsed` の段の高さ。 */
  collapsed: number;
  /** `peek` の段の高さで、一覧と詳細のどちらのシートも中身で決まるので測る。 */
  peek: number;
  /** 中身をすべて見せる高さで、中身に合わせて低くしない一覧のシートでは null。 */
  content: number | null;
};

/** `half` の段のシートの高さ（px）を、画面の大きさから求めて返す。 */
export function halfHeightPx({
  heightPx,
  rootFontSizePx,
}: SheetViewport): number {
  return Math.max(
    heightPx * SHEET_HALF.minRatio,
    Math.min(
      SHEET_HALF.contentRem * rootFontSizePx,
      heightPx * SHEET_HALF.maxRatio,
    ),
  );
}

/**
 * `expanded` の段が取れる、最も高いシートの高さ（px）を返す。
 * 画面の高さから `SHEET_EXPANDED_TOP_REM` を差し引いた高さで、画面が低くてもヘッダーの下まで届く。
 */
function maxExpandedHeightPx({
  heightPx,
  rootFontSizePx,
}: SheetViewport): number {
  return heightPx - SHEET_EXPANDED_TOP_REM * rootFontSizePx;
}

/** シートを最も高く広げても中身が収まらず、縦のスクロールが要るなら true を返す。 */
export function isSheetScrollNeeded(
  measured: MeasuredSheetHeights,
  viewport: SheetViewport,
): boolean {
  return (
    measured.content !== null &&
    measured.content > maxExpandedHeightPx(viewport)
  );
}

/**
 * `stage` の段のシートの高さ（px）を返す。
 * `expanded` の段は、中身を測っていれば中身の高さに合わせ、段の高さの順が入れ替わらないよう `half` の段の高さを下限にする。
 */
export function getSheetHeightPx(
  stage: SheetStage,
  measured: MeasuredSheetHeights,
  viewport: SheetViewport,
): number {
  if (stage === SHEET_STAGE.half) {
    return halfHeightPx(viewport);
  }

  if (stage === SHEET_STAGE.expanded) {
    const maxPx = maxExpandedHeightPx(viewport);

    return measured.content === null
      ? maxPx
      : Math.max(halfHeightPx(viewport), Math.min(measured.content, maxPx));
  }

  return stage === SHEET_STAGE.peek ? measured.peek : measured.collapsed;
}

/** `half` の段のシートの `height` に渡す値。 */
const HALF_HEIGHT_STYLE = `clamp(${SHEET_HALF.minRatio * 100}dvh, ${SHEET_HALF.contentRem}rem, ${SHEET_HALF.maxRatio * 100}dvh)`;

/** `expanded` の段のシートの `height` に渡す、最も高い値。 */
const MAX_EXPANDED_HEIGHT_STYLE = `calc(100dvh - ${SHEET_EXPANDED_TOP_REM}rem)`;

/**
 * `stage` の段のシートの `height` に渡す値を返す。
 * `half` と `expanded` の段は、端末の画面の高さの変化に追従するよう `dvh` で渡す。
 */
export function getSheetHeightStyle(
  stage: SheetStage,
  measured: MeasuredSheetHeights,
): string {
  if (stage === SHEET_STAGE.half) {
    return HALF_HEIGHT_STYLE;
  }

  if (stage === SHEET_STAGE.expanded) {
    return measured.content === null
      ? MAX_EXPANDED_HEIGHT_STYLE
      : `clamp(${HALF_HEIGHT_STYLE}, ${measured.content}px, ${MAX_EXPANDED_HEIGHT_STYLE})`;
  }

  return `${stage === SHEET_STAGE.peek ? measured.peek : measured.collapsed}px`;
}
