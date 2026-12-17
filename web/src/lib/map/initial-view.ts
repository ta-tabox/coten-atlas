/**
 * 地図の画面を開いたときの、地図の中心・era スライダーの位置・シートの段を求める純関数を置く。
 */

import { findAnchorLocus, type MapLocusCollection } from "@/lib/map/loci";
import { SHEET_STAGE, type SheetStage } from "@/lib/map/sheet";
import type { EraList } from "@/lib/schema/era";
import type { Series } from "@/lib/schema/series";

/**
 * 地図を開いたときに、era スライダーが指す era の id。
 * 地図に出るシリーズが最も多く重なる区間を選ぶ。
 * 基準の理由は docs/adr/20260911-era-slider-state-and-display.md が持つ。
 */
export const INITIAL_ERA_ID = "modern19";

/**
 * 最初に描く地図の中心を、`series` の代表点の経度と緯度で返す。
 * `series` が null か代表点を持たなければ空のオブジェクトを返し、`INITIAL_VIEW_STATE` の中心を使わせる。
 *
 * URL からシリーズを選んで開いたとき、一覧から選んだときと同じくその代表点を地図の中心に置くために使う。
 */
export function getInitialCenter(
  loci: MapLocusCollection,
  series: Series | null,
): { longitude?: number; latitude?: number } {
  const anchor = series === null ? null : findAnchorLocus(loci, series);

  if (anchor === null) {
    return {};
  }

  const [longitude, latitude] = anchor.geometry.coordinates;

  return { longitude, latitude };
}

/**
 * `eras` のうち id が `INITIAL_ERA_ID` の区間の、中央を指す era 空間の位置を返す。
 * `INITIAL_ERA_ID` の区間が `eras` に無ければ throw する。
 *
 * era 空間は `eras` の各区間を等幅に並べるので（`@/lib/era/scale` が正）、`index` 番目の区間の中央は `(index + 0.5) / eras.length` である。
 */
export function getInitialEraPosition(eras: EraList): number {
  const index = eras.findIndex((era) => era.id === INITIAL_ERA_ID);

  if (index === -1) {
    throw new Error(`eras に id が ${INITIAL_ERA_ID} の区間が無い`);
  }

  return (index + 0.5) / eras.length;
}

/**
 * 最初に描くシートの段を返す。
 * URL から選択を読んで開いたとき（`selectedSeriesId` が null でない）は、一覧から選んだときと同じく詳細カードが見える `list` の段を返し、選択が無ければ `era` の段を返す。
 */
export function getInitialSheetStage(
  selectedSeriesId: string | null,
): SheetStage {
  return selectedSeriesId === null ? SHEET_STAGE.era : SHEET_STAGE.list;
}
