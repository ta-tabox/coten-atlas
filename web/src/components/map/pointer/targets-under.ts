"use client";

/**
 * 地図のマウスイベントが当たった代表点とクラスターを、画面上の位置とシリーズに直す関数を置く。
 * タッチの入力で複数の feature が返ったときの選び方は持たず、`@/lib/map/overlap-candidates` が持つ。
 */

import type {
  MapGeoJSONFeature,
  MapLayerMouseEvent,
  MapRef,
} from "react-map-gl/maplibre";
import { parseClusterSeriesIds } from "@/lib/map/clusters";
import { CLUSTER_UNDERLAY_LAYER } from "@/lib/map/layers/cluster";
import { SELECTED_ABOVE_CLUSTER_LAYER_IDS } from "@/lib/map/layers/series-circle";
import { SERIES_UNDERLAY_LAYER } from "@/lib/map/layers/shared";
import { getNearestTarget, type HitTarget } from "@/lib/map/overlap-candidates";
import { toNearestWorldCopy } from "@/lib/map/world-copy";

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
 * `features` の Point を、feature 1 件につき 1 件の `HitTarget` にして、並びを保って返す。
 * 同じ地点が画面に何か所も現れるので、位置と経度は、押した位置かマウスの位置の経度（`pointerLongitude`）に最も近いものにする。
 */
function toTargets(
  map: MapRef,
  features: readonly MapGeoJSONFeature[],
  pointerLongitude: number,
): HitTarget[] {
  return features.flatMap((feature) => {
    if (feature.geometry.type !== "Point") {
      return [];
    }

    const { seriesId, seriesIds } = feature.properties;
    const [longitude, latitude] = feature.geometry.coordinates;
    const coordinates = toNearestWorldCopy(
      [longitude, latitude],
      pointerLongitude,
    );
    const screen = map.project(coordinates);

    return [
      {
        x: screen.x,
        y: screen.y,
        seriesIds:
          typeof seriesId === "string"
            ? [seriesId]
            : parseClusterSeriesIds(seriesIds),
        coordinates,
      },
    ];
  });
}

/**
 * マウスの入力のイベントで、地図が返した feature の先頭の 1 件を返す。
 * 地図は円に当たった feature だけを上のレイヤから先に並べて返すので、先頭は見えている円を押した結果と一致する。
 * 当たった feature が無ければ null を返す。
 */
function findTargetUnderMouse(
  map: MapRef,
  event: MapLayerMouseEvent,
): HitTarget | null {
  return toTargets(map, event.features ?? [], event.lngLat.lng)[0] ?? null;
}

/**
 * タッチの入力のイベントで、押した位置の周り 44px 四方に入る feature のうち、押した位置に最も近い 1 件を返す。
 * 検索の範囲は円に当たっていない feature も返し、レイヤの順は指に近い順にならないので、距離で選ぶ。
 * 範囲に feature が無ければ null を返す。
 */
function findTargetUnderTouch(
  map: MapRef,
  event: MapLayerMouseEvent,
): HitTarget | null {
  const { x, y } = event.point;
  const features = map.queryRenderedFeatures(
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
  );

  return getNearestTarget(
    event.point,
    toTargets(map, features, event.lngLat.lng),
  );
}

/**
 * 地図のマウスイベントが当たった代表点かクラスターのうち、候補のシリーズを持つ 1 件を返す。
 * 当たったものが無ければ null を返す。
 * クラスターはまとめたシリーズ全部を、単独の代表点は自分のシリーズだけを持つ。
 *
 * `isTouchEvent` が false の入力は、そのような端末のタッチも含めて判定が淡い円の大きさに留まる。
 */
export function findTargetUnder(
  map: MapRef,
  event: MapLayerMouseEvent,
): HitTarget | null {
  return isTouchEvent(event)
    ? findTargetUnderTouch(map, event)
    : findTargetUnderMouse(map, event);
}
