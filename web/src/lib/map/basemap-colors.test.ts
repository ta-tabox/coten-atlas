/**
 * ベースマップのスタイルの色を公開画面の配色へ揃える関数のテストを置く。
 * レイヤの形は OpenFreeMap の positron のスタイルから写した。
 */

import { describe, expect, it } from "vitest";
import { BASEMAP_COLORS, toBasemapColorStyle } from "@/lib/map/basemap-colors";

const BACKGROUND = {
  id: "background",
  type: "background",
  paint: { "background-color": "rgb(242,243,240)" },
};

const WATER = {
  id: "water",
  type: "fill",
  "source-layer": "water",
  paint: { "fill-antialias": true, "fill-color": "rgb(194, 200, 202)" },
};

const BOUNDARY = {
  id: "boundary_2",
  type: "line",
  paint: { "line-color": "hsl(0,0%,70%)", "line-width": 1 },
};

const ROAD_CASING = {
  id: "highway_major_casing",
  type: "line",
  paint: { "line-color": "rgb(213, 213, 213)", "line-width": 3 },
};

const ROAD_INNER = {
  id: "highway_major_inner",
  type: "line",
  paint: { "line-color": "#fff", "line-width": 2 },
};

const COUNTRY_LABEL = {
  id: "label_country_1",
  type: "symbol",
  layout: { "text-field": ["get", "name"] },
  paint: { "text-color": "#000", "text-halo-color": "#fff" },
};

const WATER_LABEL = {
  id: "water_name_point_label",
  type: "symbol",
  layout: { "text-field": ["get", "name"] },
  paint: { "text-color": "#495e91" },
};

const GLACIER = {
  id: "landcover_glacier",
  type: "fill",
  paint: { "fill-color": "hsl(0,0%,98%)", "fill-opacity": 1 },
};

const RIVER_LABEL = {
  id: "waterway_line_label",
  type: "symbol",
  paint: { "text-color": "hsl(0,0%,66%)" },
};

/** `layers` を持つスタイルを作る。 */
function styleOf(...layers: { id: string; type: string }[]) {
  return { version: 8, sources: {}, layers };
}

describe("toBasemapColorStyle", () => {
  it("陸地・水域・境界・道路の縁のレイヤの色を、それぞれの色の値にする", () => {
    const [background, water, boundary, casing] = toBasemapColorStyle(
      styleOf(BACKGROUND, WATER, BOUNDARY, ROAD_CASING),
    ).layers;

    expect(background).toHaveProperty("paint", {
      "background-color": BASEMAP_COLORS.land,
    });
    expect(water).toHaveProperty("paint", {
      "fill-antialias": true,
      "fill-color": BASEMAP_COLORS.water,
    });
    expect(boundary).toHaveProperty("paint", {
      "line-color": BASEMAP_COLORS.boundary,
      "line-width": 1,
    });
    expect(casing).toHaveProperty("paint", {
      "line-color": BASEMAP_COLORS.road,
      "line-width": 3,
    });
  });

  it("国名の文字の色だけを置き換え、文字の縁の色は残す", () => {
    const [label] = toBasemapColorStyle(styleOf(COUNTRY_LABEL)).layers;

    expect(label).toHaveProperty("paint", {
      "text-color": BASEMAP_COLORS.label,
      "text-halo-color": "#fff",
    });
  });

  it("氷のレイヤと海の名前の文字の色を、それぞれの色の値にする", () => {
    const [glacier, waterLabel] = toBasemapColorStyle(
      styleOf(GLACIER, WATER_LABEL),
    ).layers;

    expect(glacier).toHaveProperty("paint", {
      "fill-color": BASEMAP_COLORS.ice,
      "fill-opacity": 1,
    });
    expect(waterLabel).toHaveProperty("paint", {
      "text-color": BASEMAP_COLORS["water-label"],
    });
  });

  it("対象にない id のレイヤ（道路の白い芯・川の名前）は書き換えない", () => {
    const style = styleOf(ROAD_INNER, RIVER_LABEL);

    expect(toBasemapColorStyle(style).layers).toEqual(style.layers);
  });

  it("渡したスタイルを書き換えない", () => {
    const style = styleOf(WATER);

    toBasemapColorStyle(style);

    expect(style.layers[0]).toBe(WATER);
    expect(WATER.paint["fill-color"]).toBe("rgb(194, 200, 202)");
  });

  it("layers が配列でなければ throw する", () => {
    expect(() =>
      toBasemapColorStyle({ layers: undefined } as unknown as { layers: [] }),
    ).toThrow();
  });
});
