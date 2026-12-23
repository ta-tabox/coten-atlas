import type { MapRef } from "react-map-gl/maplibre";
import { describe, expect, it, vi } from "vitest";
import { withProjectedAnchor } from "@/components/map/pointer/project-anchor";

/** 経度 1 度を 1px に描き、経度 `originLongitude` を画面の左端に置く偽の地図を作る。 */
function getMap(originLongitude: number): MapRef {
  return {
    project: ([longitude, latitude]: [number, number]) => ({
      x: longitude - originLongitude,
      y: latitude,
    }),
  } as unknown as MapRef;
}

describe("withProjectedAnchor", () => {
  const overlayPoint = {
    seriesIds: ["a", "b"],
    coordinates: [10, 20] as [number, number],
    anchor: { x: 60, y: 20 },
  };

  it("経度と緯度を画面上の位置にし、ほかの値を保ったまま anchor を差し替える", () => {
    const result = withProjectedAnchor(overlayPoint, getMap(-40));

    expect(result).toEqual({ ...overlayPoint, anchor: { x: 50, y: 20 } });
    expect(overlayPoint.anchor).toEqual({ x: 60, y: 20 });
  });

  it("地図の中心の経度が 360 度飛んだら、直前の位置に近い世界のコピーへ経度を替える", () => {
    const result = withProjectedAnchor(overlayPoint, getMap(320));

    expect(result.coordinates).toEqual([370, 20]);
    expect(result.anchor).toEqual({ x: 50, y: 20 });
  });
});
