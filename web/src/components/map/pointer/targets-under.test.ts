/** 経度 1 度を 1px に描く偽の地図で、当たった代表点の画面上の位置が、何か所も現れる同じ地点のうちマウスに最も近い位置になることを見る。 */

import type { MapLayerMouseEvent, MapRef } from "react-map-gl/maplibre";
import { describe, expect, it } from "vitest";
import { findTargetUnder } from "@/components/map/pointer/targets-under";

const fakeMap = {
  project: ([longitude, latitude]: [number, number]) => ({
    x: longitude,
    y: latitude,
  }),
} as unknown as MapRef;

/** 経度 `pointerLongitude` にマウスがあり、経度 139 の代表点の feature が当たったイベントを作る。 */
function getEvent(pointerLongitude: number): MapLayerMouseEvent {
  return {
    originalEvent: {},
    lngLat: { lng: pointerLongitude, lat: 35 },
    features: [
      {
        geometry: { type: "Point", coordinates: [139, 35] },
        properties: { seriesId: "perry" },
      },
    ],
  } as unknown as MapLayerMouseEvent;
}

describe("findTargetUnder", () => {
  it.each([
    { pointerLongitude: 138, expected: 139 },
    { pointerLongitude: -222, expected: -221 },
    { pointerLongitude: 500, expected: 499 },
  ])(
    "マウスが経度 $pointerLongitude にあれば、経度 139 の代表点を経度 $expected の位置にする",
    ({ pointerLongitude, expected }) => {
      const target = findTargetUnder(fakeMap, getEvent(pointerLongitude));

      expect(target?.x).toBe(expected);
      expect(target?.coordinates).toEqual([expected, 35]);
    },
  );
});
