/**
 * スマホの幅のシートの、段ごとの高さを、測った値と画面の大きさから求める計算を置く。
 * DOM は読まず、測った値と画面の大きさは `@/components/sheet-height/measure-sheet` が読んで渡す。
 */

import { SHEET_STAGE, type SheetStage } from "@/lib/map/sheet";

/** `list` の段のシートの高さが、画面の高さ（`dvh`）に占める割合。 */
const SHEET_LIST_RATIO = 0.5;

/**
 * `full` の段で、画面の上端に残す高さ（rem）。
 * 上端のヘッダー（`--spacing-header`）と、その下に出る出典表記が、シートに隠れない高さにする。
 */
const SHEET_FULL_TOP_REM = 5.5;

/** シートの高さを決める、画面の高さとルート要素の文字の大きさ（どちらも px）。 */
export type SheetViewport = { heightPx: number; rootFontSizePx: number };

/**
 * 描いた要素を測った、シートの高さ（px）。
 * CSS の transition は `height: auto` から動かせないので、中身で決まる段の高さも数値で持つ。
 */
export type MeasuredSheetHeights = {
  /** `closed` の段の高さ。 */
  closed: number;
  /** `era` の段の高さで、一覧と詳細のどちらのシートも中身で決まるので測る。 */
  era: number;
  /** 中身をすべて見せる高さで、中身に合わせて低くしない一覧のシートでは null。 */
  content: number | null;
};

/** `list` の段のシートの高さ（px）を、画面の高さ（`viewportHeight`、px）から求めて返す。 */
export function listHeightPx(viewportHeight: number): number {
  return viewportHeight * SHEET_LIST_RATIO;
}

/**
 * `full` の段が取れる、最も高いシートの高さ（px）を返す。
 * 画面の高さから `SHEET_FULL_TOP_REM` を差し引いた高さで、画面が低くてもヘッダーの下まで届く。
 */
function maxFullHeightPx({ heightPx, rootFontSizePx }: SheetViewport): number {
  return heightPx - SHEET_FULL_TOP_REM * rootFontSizePx;
}

/** シートを最も高く広げても中身が収まらず、縦のスクロールが要るなら true を返す。 */
export function isSheetScrollNeeded(
  measured: MeasuredSheetHeights,
  viewport: SheetViewport,
): boolean {
  return (
    measured.content !== null && measured.content > maxFullHeightPx(viewport)
  );
}

/**
 * `stage` の段のシートの高さ（px）を返す。
 * `full` の段は、中身を測っていれば中身の高さに合わせ、段の高さの順が入れ替わらないよう `list` の段の高さを下限にする。
 */
export function getSheetHeightPx(
  stage: SheetStage,
  measured: MeasuredSheetHeights,
  viewport: SheetViewport,
): number {
  if (stage === SHEET_STAGE.list) {
    return listHeightPx(viewport.heightPx);
  }

  if (stage === SHEET_STAGE.full) {
    const maxPx = maxFullHeightPx(viewport);

    return measured.content === null
      ? maxPx
      : Math.max(
          listHeightPx(viewport.heightPx),
          Math.min(measured.content, maxPx),
        );
  }

  return stage === SHEET_STAGE.era ? measured.era : measured.closed;
}

/** `list` の段のシートの `height` に渡す値。 */
const LIST_HEIGHT_STYLE = `${SHEET_LIST_RATIO * 100}dvh`;

/** `full` の段のシートの `height` に渡す、最も高い値。 */
const MAX_FULL_HEIGHT_STYLE = `calc(100dvh - ${SHEET_FULL_TOP_REM}rem)`;

/**
 * `stage` の段のシートの `height` に渡す値を返す。
 * `list` と `full` の段は、端末の画面の高さの変化に追従するよう `dvh` で渡す。
 */
export function getSheetHeightStyle(
  stage: SheetStage,
  measured: MeasuredSheetHeights,
): string {
  if (stage === SHEET_STAGE.list) {
    return LIST_HEIGHT_STYLE;
  }

  if (stage === SHEET_STAGE.full) {
    return measured.content === null
      ? MAX_FULL_HEIGHT_STYLE
      : `clamp(${LIST_HEIGHT_STYLE}, ${measured.content}px, ${MAX_FULL_HEIGHT_STYLE})`;
  }

  return `${stage === SHEET_STAGE.era ? measured.era : measured.closed}px`;
}
