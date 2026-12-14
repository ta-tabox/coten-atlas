"use client";

/**
 * 地図のマウスイベントが当たった代表点とクラスターを、画面上の位置とシリーズに直す関数を置く。
 * 当たった feature のどれを候補にするかは持たず、`@/lib/map/overlap-candidates` が持つ。
 */

import type { MapLayerMouseEvent, MapRef } from "react-map-gl/maplibre";
import { parseClusterSeriesIds } from "@/lib/map/clusters";
import { CLUSTER_UNDERLAY_LAYER } from "@/lib/map/layers/cluster";
import { SELECTED_ABOVE_CLUSTER_LAYER_IDS } from "@/lib/map/layers/series-circle";
import { SERIES_UNDERLAY_LAYER } from "@/lib/map/layers/shared";
import type { HitTarget } from "@/lib/map/overlap-candidates";

/**
 * タッチの入力で、押した位置の周りの判定の範囲の一辺の半分（px）。
 * 一辺 44px は Apple HIG の最小のタップ領域で、描く淡い円（半径 12px）は変えない。
 */
const TOUCH_HIT_HALF_SIZE_PX = 22;

/**
 * 地図のマウスイベントが、タッチの入力から来たなら true を返す。
 * `PointerEvent.pointerType` を持たないイベントはマウスとして扱い、false を返す。
 */
export function isTouchEvent(event: MapLayerMouseEvent): boolean {
  const original = event.originalEvent;

  return (
    original !== undefined &&
    "pointerType" in original &&
    original.pointerType === "touch"
  );
}

/**
 * 地図のマウスイベントが当たった代表点とクラスターを、feature 1 件につき 1 件の `HitTarget` にして返す。
 * クラスターはまとめたシリーズ全部を、単独の代表点は自分のシリーズだけを持つ。
 *
 * タッチの入力はイベントの位置の周り 44px 四方、それ以外はイベントの位置の点だけを調べる。
 * `isTouchEvent` が false の入力は、そのような端末のタッチも含めて判定が淡い円の大きさに留まる。
 */
export function listTargetsUnder(
  map: MapRef,
  event: MapLayerMouseEvent,
): HitTarget[] {
  const { x, y } = event.point;
  const features = isTouchEvent(event)
    ? map.queryRenderedFeatures(
        [
          [x - TOUCH_HIT_HALF_SIZE_PX, y - TOUCH_HIT_HALF_SIZE_PX],
          [x + TOUCH_HIT_HALF_SIZE_PX, y + TOUCH_HIT_HALF_SIZE_PX],
        ],
        {
          layers: [
            SERIES_UNDERLAY_LAYER.id,
            SELECTED_ABOVE_CLUSTER_LAYER_IDS.underlay,
            CLUSTER_UNDERLAY_LAYER.id,
          ],
        },
      )
    : event.features;

  return (features ?? []).flatMap((feature) => {
    if (feature.geometry.type !== "Point") {
      return [];
    }

    const { seriesId, seriesIds } = feature.properties;
    const [longitude, latitude] = feature.geometry.coordinates;
    const screen = map.project([longitude, latitude]);

    return [
      {
        x: screen.x,
        y: screen.y,
        seriesIds:
          typeof seriesId === "string"
            ? [seriesId]
            : parseClusterSeriesIds(seriesIds),
        coordinates: [longitude, latitude],
      },
    ];
  });
}
