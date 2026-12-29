/**
 * 地図をいまのズームから拡大・縮小できるかの判定と、ズームから世界の大きさを求めるための定数を置く。
 */

/** ズーム 0 の世界の一辺の長さ（px）で、MapLibre の既定のタイルの大きさ。 */
export const WORLD_SIZE_AT_ZOOM_0_PX = 512;

/** 下限や上限と同じズームとみなす差で、MapLibre が高さから求める下限との計算の誤差を吸収する。 */
const ZOOM_TOLERANCE = 0.001;

/** ズームが届く範囲を決める、現在のズームと、地図に設定した下限と上限と、地図の高さ（px）。 */
export type MapZoomState = {
  zoom: number;
  minZoom: number;
  maxZoom: number;
  heightPx: number;
};

/** 地図をいまより拡大できるなら true を返す。 */
export function canZoomIn({ zoom, maxZoom }: MapZoomState): boolean {
  return zoom < maxZoom - ZOOM_TOLERANCE;
}

/**
 * 地図をいまより縮小できるなら true を返す。
 *
 * MapLibre は、世界の高さが地図の高さより小さくなるズームを取らせないので、設定した下限（`minZoom`）に届く前に縮小が止まることがある。
 */
export function canZoomOut({ zoom, minZoom, heightPx }: MapZoomState): boolean {
  const fittingZoom = Math.log2(heightPx / WORLD_SIZE_AT_ZOOM_0_PX);

  return zoom > Math.max(minZoom, fittingZoom) + ZOOM_TOLERANCE;
}
