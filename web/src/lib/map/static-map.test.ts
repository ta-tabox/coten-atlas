/**
 * 動かない地図のパスが、点と描く範囲を同じ座標で返すかを見る。
 */

import { describe, expect, it } from "vitest";
import { getStaticMap } from "@/lib/map/static-map";
import type { LocusCollection } from "@/lib/schema/locus";

/** 経度と緯度を 1 点だけ持つ事物の一覧を作る。 */
function createLoci(coordinates: [number, number]): LocusCollection {
  return {
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        geometry: { type: "Point", coordinates },
        properties: {
          id: "place",
          seriesId: "series",
          timeRange: "series",
          name: "地点",
        },
      },
    ],
  };
}

describe("getStaticMap", () => {
  it("経度 0・緯度 0 の点を、世界地図の中央に長さ 0 の線で置く", () => {
    expect(getStaticMap(createLoci([0, 0])).dotsPath).toBe("M8192 8192h0");
  });

  it.each<[string, [number, number]]>([
    ["ローマ", [12.5, 41.9]],
    ["東京", [139.7, 35.7]],
  ])("%s の点は、描く範囲の内側に入る", (_name, coordinates) => {
    const { viewBox, dotsPath } = getStaticMap(createLoci(coordinates));
    const [left, top, width, height] = viewBox.split(" ").map(Number);
    const [x, y] = dotsPath.slice(1, -2).split(" ").map(Number);

    expect(x).toBeGreaterThan(left);
    expect(x).toBeLessThan(left + width);
    expect(y).toBeGreaterThan(top);
    expect(y).toBeLessThan(top + height);
  });
});
