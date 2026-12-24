/**
 * スマホの幅のシートが取る 4 つの段と、段の移り方を決める計算を置く。
 * シートの描画と指の操作の受け取りは `@/components/bottom-sheet/BottomSheet` が持つ。
 */

/** シートの段の名前で、シートの高さが低い順に並べる。 */
export const SHEET_STAGE = {
  /** 取っ手だけを出す。 */
  closed: "closed",
  /**
   * 中身の頭だけを出す。
   * 一覧のシートは見出しと era スライダーまで、詳細のシートは題・年代・地名までを見せる。
   */
  era: "era",
  /** 画面の高さの半分まで出す。 */
  list: "list",
  /**
   * 画面の上端のヘッダーの下まで出す。
   * 詳細のシートは、中身がそれより短ければ中身に合わせて低くし、`list` の段より低くはしない。
   */
  full: "full",
} as const;

export type SheetStage = (typeof SHEET_STAGE)[keyof typeof SHEET_STAGE];

/**
 * 一覧のシートが取る段を低い順に並べたもの。
 * キーボードの循環とドラッグの行き先が移る順を決める。
 */
export const SHEET_STAGES: readonly SheetStage[] = [
  SHEET_STAGE.closed,
  SHEET_STAGE.era,
  SHEET_STAGE.list,
  SHEET_STAGE.full,
];

/** `list` の段のシートの高さが、画面の高さ（`dvh`）に占める割合。 */
export const SHEET_LIST_RATIO = 0.5;

/**
 * `full` の段で、画面の上端に残す高さ（rem）。
 * 上端のヘッダー（`--spacing-header`）と、その下に出る出典表記が、シートに隠れない高さにする。
 */
export const SHEET_FULL_TOP_REM = 5.5;

/** `list` の段のシートの高さ（px）を、画面の高さ（`viewportHeight`、px）から求めて返す。 */
export function listHeightPx(viewportHeight: number): number {
  return viewportHeight * SHEET_LIST_RATIO;
}

/**
 * `full` の段のシートの高さ（px）を、画面の高さ（`viewportHeight`、px）とルート要素の文字の大きさ（`rootFontSizePx`、px）から求めて返す。
 * 画面の高さから `SHEET_FULL_TOP_REM` を差し引いた高さで、画面が低くてもヘッダーの下まで届く。
 */
export function fullHeightPx(
  viewportHeight: number,
  rootFontSizePx: number,
): number {
  return viewportHeight - SHEET_FULL_TOP_REM * rootFontSizePx;
}

/**
 * 中身をすべて見せるシートの高さ（`contentPx`）に合わせた、`full` の段の高さ（px）を返す。
 * 段の高さの順が入れ替わらないよう、`list` の段の高さ（`listPx`）を下限にし、`fullHeightPx` の高さ（`maxPx`）を上限にする。
 */
export function fitFullHeightPx({
  contentPx,
  listPx,
  maxPx,
}: {
  contentPx: number;
  listPx: number;
  maxPx: number;
}): number {
  return Math.max(listPx, Math.min(contentPx, maxPx));
}

/**
 * 詳細のシートが取る段を低い順に並べたもの。
 * 下げきっても `era` の段で止まり、詳細を閉じる操作はシートの外のボタンが持つ。
 */
export const DETAIL_SHEET_STAGES: readonly SheetStage[] = [
  SHEET_STAGE.era,
  SHEET_STAGE.list,
  SHEET_STAGE.full,
];

/** 指を離したときの速さ（px/ms）のうち、離した位置に最も近い段でなく、動いた向きの隣の段へ移す下限。 */
export const SHEET_FLICK_VELOCITY_PX_PER_MS = 0.5;

/** 一番高い段より上と一番低い段より下へ指を動かしたときに、シートの高さが指の移動に付いて動く割合。 */
export const SHEET_EDGE_RESISTANCE = 1 / 3;

/** シートが取る段の一つと、その段のシートの高さ（px）。 */
export type SheetStop = { stage: SheetStage; heightPx: number };

/**
 * 取っ手のボタンをキーボードか読み上げで押したときに移る段を、シートが取る段（`stages`、低い順）の中から返す。
 * 低い方から 1 段ずつ上がり、一番高い段からは一番低い段へ戻る。
 *
 * ドラッグができない操作でも、すべての段へ届くための循環である。
 */
export function nextSheetStage(
  stage: SheetStage,
  stages: readonly SheetStage[],
): SheetStage {
  const index = stages.indexOf(stage);

  return stages[(index + 1) % stages.length];
}

/**
 * 取っ手を指かマウスでタップしたときに移る段を返す。
 * `closed` の段は `era` の段へ、`era` と `list` の段は `full` の段へ広げ、`full` の段は `list` の段へ戻す。
 */
export function getHandleTapStage(stage: SheetStage): SheetStage {
  if (stage === SHEET_STAGE.closed) {
    return SHEET_STAGE.era;
  }

  return stage === SHEET_STAGE.full ? SHEET_STAGE.list : SHEET_STAGE.full;
}

/**
 * シートの中の押せる要素でない場所をタップしたときに移る段を返す。
 * `era` と `list` の段は `full` の段へ広げ、`closed` と `full` の段は変えない。
 */
export function getBodyTapStage(stage: SheetStage): SheetStage {
  return stage === SHEET_STAGE.era || stage === SHEET_STAGE.list
    ? SHEET_STAGE.full
    : stage;
}

/**
 * ドラッグの途中のシートの高さ（px）を、指の位置から求めた高さ（`rawHeightPx`）と、一番低い段と一番高い段の高さ（`minPx`・`maxPx`）から返す。
 * 二つの段の間ではそのまま返し、外では外へ出た分と `SHEET_EDGE_RESISTANCE` の積だけ外へ出す。
 */
export function getDragHeightPx(
  rawHeightPx: number,
  minPx: number,
  maxPx: number,
): number {
  if (rawHeightPx > maxPx) {
    return maxPx + (rawHeightPx - maxPx) * SHEET_EDGE_RESISTANCE;
  }

  if (rawHeightPx < minPx) {
    return minPx - (minPx - rawHeightPx) * SHEET_EDGE_RESISTANCE;
  }

  return rawHeightPx;
}

/** 離したときの速さを、離す前のこの時間（ms）の間の動きから求める。 */
export const SHEET_VELOCITY_WINDOW_MS = 100;

/** ドラッグの間に記録する、シートの高さ（px）と、その高さにした時刻（ms）。 */
export type SheetDragSample = { heightPx: number; time: number };

/**
 * ドラッグの記録（`samples`、古い順）に新しい記録（`sample`）を足し、`sample` の時刻から `SHEET_VELOCITY_WINDOW_MS` より前の記録を除いた記録を返す。
 * 除くのは、ゆっくり動かしてから最後に速く動かして離したときに、速さを最後の動きで決めるため。
 */
export function addSheetDragSample(
  samples: readonly SheetDragSample[],
  sample: SheetDragSample,
): SheetDragSample[] {
  return [
    ...samples.filter(
      (previous) => sample.time - previous.time <= SHEET_VELOCITY_WINDOW_MS,
    ),
    sample,
  ];
}

/**
 * ドラッグの記録（`samples`、古い順）と指を離した時刻（`releaseTime`、ms）から、離したときの速さ（px/ms、上向きが正）を返す。
 * 離した時刻から `SHEET_VELOCITY_WINDOW_MS` 以内の記録のうち、最初と最後の高さの差を、最初の記録から離すまでの時間で割る。
 * その間の記録が 2 つに満たないか、時間が 0 なら 0 を返す。
 *
 * 離すまでの時間で割るのは、速く動かした後に止めてから離したときに、止まる前の速さで隣の段へ移さないため。
 */
export function getSheetReleaseVelocity({
  samples,
  releaseTime,
}: {
  samples: readonly SheetDragSample[];
  releaseTime: number;
}): number {
  const recent = samples.filter(
    (sample) => releaseTime - sample.time <= SHEET_VELOCITY_WINDOW_MS,
  );

  if (recent.length < 2) {
    return 0;
  }

  const first = recent[0];
  const last = recent[recent.length - 1];
  const elapsed = releaseTime - first.time;

  return elapsed > 0 ? (last.heightPx - first.heightPx) / elapsed : 0;
}

/**
 * 指を離したときにシートを移す段を、シートが取る段と高さ（`stops`、低い順）・離したときの高さ（`heightPx`）・離したときの速さ（`velocityPxPerMs`、上向きが正）から返す。
 * 速さが `SHEET_FLICK_VELOCITY_PX_PER_MS` 以上なら、離した高さより動いた向きにある最も近い段を返し、その向きに段が無ければ端の段を返す。
 * 速さが下限より小さければ、離した高さに最も近い段を返す。
 */
export function getReleaseStage({
  stops,
  heightPx,
  velocityPxPerMs,
}: {
  stops: readonly SheetStop[];
  heightPx: number;
  velocityPxPerMs: number;
}): SheetStage {
  if (velocityPxPerMs >= SHEET_FLICK_VELOCITY_PX_PER_MS) {
    const above = stops.find((stop) => stop.heightPx > heightPx);

    return (above ?? stops[stops.length - 1]).stage;
  }

  if (velocityPxPerMs <= -SHEET_FLICK_VELOCITY_PX_PER_MS) {
    const below = stops.findLast((stop) => stop.heightPx < heightPx);

    return (below ?? stops[0]).stage;
  }

  const nearest = stops.reduce((best, stop) =>
    Math.abs(stop.heightPx - heightPx) < Math.abs(best.heightPx - heightPx)
      ? stop
      : best,
  );

  return nearest.stage;
}
