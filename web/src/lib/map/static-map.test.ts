/**
 * 動かない地図の SVG が、点と描く範囲を同じ座標で持つかを見る。
 */

import { describe, expect, it } from "vitest";
import { getStaticMapSvg } from "@/lib/map/static-map";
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

/** SVG の文字列（`svg`）から、点を置いた位置の x と y を返す。 */
function getDot(svg: string): number[] {
  const match = /M(\d+) (\d+)h0/.exec(svg);

  return (match ?? []).slice(1).map(Number);
}

/** SVG の文字列（`svg`）から、描く範囲の左・上・幅・高さを返す。 */
function getViewBox(svg: string): number[] {
  const match = /viewBox="([^"]+)"/.exec(svg);

  return (match?.[1] ?? "").split(" ").map(Number);
}

describe("getStaticMapSvg", () => {
  it("経度 0・緯度 0 の点を、世界地図の中央に置く", () => {
    expect(getDot(getStaticMapSvg(createLoci([0, 0])))).toEqual([8192, 8192]);
  });

  it.each<[string, [number, number]]>([
    ["ローマ", [12.5, 41.9]],
    ["東京", [139.7, 35.7]],
  ])("%s の点は、描く範囲の内側に入る", (_name, coordinates) => {
    const svg = getStaticMapSvg(createLoci(coordinates));
    const [left, top, width, height] = getViewBox(svg);
    const [x, y] = getDot(svg);

    expect(x).toBeGreaterThan(left);
    expect(x).toBeLessThan(left + width);
    expect(y).toBeGreaterThan(top);
    expect(y).toBeLessThan(top + height);
  });
});
