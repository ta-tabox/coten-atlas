/**
 * 地図を開いたときの中心・era スライダーの位置・シートの段が、選択の有無と `eras` の並びから決まることを検証する。
 */

import { describe, expect, it } from "vitest";
import {
  getInitialCenter,
  getInitialEraPosition,
  getInitialSheetStage,
} from "@/lib/map/initial-view";
import type { MapLocusCollection } from "@/lib/map/loci";
import { parseEras } from "@/lib/schema/era";
import {
  ANCHOR_UNLOCATED,
  type Series,
  TIME_RANGE_UNTIMED,
} from "@/lib/schema/series";

/** `anchor` だけを変え、残りの欄を埋めたシリーズを返す。 */
function toSeries(id: string, anchor: string): Series {
  return {
    id,
    title: id,
    anchor,
    season: 1,
    timeRange: TIME_RANGE_UNTIMED,
    region: "ヨーロッパ",
    links: {},
    tags: ["集団"],
  };
}

/** スパルタの代表点 1 件だけを持つ事物の全件。 */
const LOCI: MapLocusCollection = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      geometry: { type: "Point", coordinates: [22.43, 37.07] },
      properties: {
        id: "sparta-city",
        seriesId: "sparta",
        name: "スパルタ",
        timeStart: -900,
        timeEnd: -200,
      },
    },
  ],
};

describe("getInitialCenter", () => {
  it("代表点を持つシリーズを選んで開くと、代表点の経度と緯度を返す", () => {
    expect(getInitialCenter(LOCI, toSeries("sparta", "sparta-city"))).toEqual({
      longitude: 22.43,
      latitude: 37.07,
    });
  });

  it("選択が無いか、位置なしのシリーズを選んで開くと、空のオブジェクトを返す", () => {
    expect(getInitialCenter(LOCI, null)).toEqual({});
    expect(getInitialCenter(LOCI, toSeries("okane", ANCHOR_UNLOCATED))).toEqual(
      {},
    );
  });
});

describe("getInitialEraPosition", () => {
  it("modern19 が 4 区間のうち 3 番目なら、era 空間の 5/8 を返す", () => {
    const eras = parseEras([
      { id: "ancient", label: "古代", start: -800, end: 550 },
      { id: "medieval", label: "中世", start: 550, end: 1800 },
      { id: "modern19", label: "19世紀", start: 1800, end: 1900 },
      { id: "modern20a", label: "〜WWII", start: 1900, end: 1945 },
    ]);

    expect(getInitialEraPosition(eras)).toBe(5 / 8);
  });

  it("modern19 の区間が無ければ throw する", () => {
    const eras = parseEras([
      { id: "ancient", label: "古代", start: -800, end: 550 },
    ]);

    expect(() => getInitialEraPosition(eras)).toThrow("modern19");
  });
});

describe("getInitialSheetStage", () => {
  it("選択を持って開くと list の段、選択が無ければ era の段を返す", () => {
    expect(getInitialSheetStage("sparta")).toBe("list");
    expect(getInitialSheetStage(null)).toBe("era");
  });
});
