/**
 * レイヤ定義は宣言的なデータなので、描画でなく定義を見る。
 * jsdom に WebGL は無く、描いた結果を確かめる手立てがこの層に無い（docs/HARNESS.md「1. 検証の層構造」）。
 */

import { describe, expect, it } from "vitest";
import {
  type CurrentWindow,
  fadeOpacity,
  overlapRatio,
} from "@/lib/era/window";
import {
  selectionCircleLayerIn,
  seriesCircleLayerIn,
} from "@/lib/map/layers/series-circle";
import { MAP_COLORS, SERIES_CIRCLE_LAYER } from "@/lib/map/layers/shared";
import type { MapLocusCollection, MapLocusFeature } from "@/lib/map/loci";
import {
  ANCHOR_UNLOCATED,
  type Series,
  TIME_RANGE_UNTIMED,
} from "@/lib/schema/series";

const WINDOW: CurrentWindow = { start: 100, end: 200 };

/**
 * `id` の事物を、`timeStart` から `timeEnd` までの年で 1 件作る。
 * シリーズの id は事物の id と同じにする。
 */
function locusOf(
  id: string,
  timeStart: number,
  timeEnd: number,
): MapLocusFeature {
  return {
    type: "Feature",
    geometry: { type: "Point", coordinates: [0, 0] },
    properties: { id, seriesId: id, name: id, timeStart, timeEnd },
  };
}

/** `id` のシリーズを、`timeRange` の年で 1 件作る。 */
function seriesOf(id: string, timeRange: Series["timeRange"]): Series {
  return {
    id,
    title: id,
    season: 1,
    anchor: ANCHOR_UNLOCATED,
    timeRange,
    region: "ヨーロッパ",
    links: {},
    tags: ["人物"],
  };
}

/** `features` を地図へ渡す形の全件にする。 */
function lociOf(...features: MapLocusFeature[]): MapLocusCollection {
  return { type: "FeatureCollection", features };
}

describe("seriesCircleLayerIn", () => {
  it("事物ごとの窓との重なりから求めた濃さを、そのまま不透明度にする", () => {
    const inside = locusOf("inside", 120, 140);
    const partial = locusOf("partial", 190, 300);

    const layer = seriesCircleLayerIn(WINDOW, lociOf(inside, partial));

    expect(layer.paint?.["circle-opacity"]).toEqual([
      "match",
      ["get", "id"],
      "inside",
      1,
      "partial",
      fadeOpacity(overlapRatio(WINDOW, { start: 190, end: 300 })),
      0,
    ]);
  });

  it("窓と重ならない事物を filter で除く", () => {
    const inside = locusOf("inside", 120, 140);
    const outside = locusOf("outside", 500, 600);

    const layer = seriesCircleLayerIn(WINDOW, lociOf(inside, outside));

    expect(layer.filter).toEqual([
      "in",
      ["get", "id"],
      ["literal", ["inside"]],
    ]);
  });

  it("窓と重なる事物が 1 件も無ければ、不透明度を 0 にする", () => {
    const outside = locusOf("outside", 500, 600);

    const layer = seriesCircleLayerIn(WINDOW, lociOf(outside));

    expect(layer.paint?.["circle-opacity"]).toBe(0);
    expect(layer.filter).toEqual(["in", ["get", "id"], ["literal", []]]);
  });

  it("窓が動くと circle-opacity が変わる", () => {
    const loci = lociOf(locusOf("partial", 190, 300));

    const before = seriesCircleLayerIn(WINDOW, loci);
    const after = seriesCircleLayerIn({ start: 150, end: 250 }, loci);

    expect(after.paint?.["circle-opacity"]).not.toEqual(
      before.paint?.["circle-opacity"],
    );
  });

  it("不透明度の遷移を 0 にする", () => {
    const layer = seriesCircleLayerIn(WINDOW, lociOf());

    expect(layer.paint?.["circle-opacity-transition"]).toEqual({
      duration: 0,
    });
  });

  it("id と色と半径は SERIES_CIRCLE_LAYER から変えない", () => {
    const layer = seriesCircleLayerIn(WINDOW, lociOf());

    expect(layer.id).toBe(SERIES_CIRCLE_LAYER.id);
    expect(layer.paint?.["circle-color"]).toBe(
      SERIES_CIRCLE_LAYER.paint?.["circle-color"],
    );
    expect(layer.paint?.["circle-radius"]).toBe(
      SERIES_CIRCLE_LAYER.paint?.["circle-radius"],
    );
  });
});

describe("selectionCircleLayerIn", () => {
  const SELECTED = seriesOf("selected", { start: 100, end: 200 });
  const CONTEMPORARY = seriesOf("contemporary", { start: 150, end: 250 });

  it("選択中のシリーズと、年が重なるシリーズの事物だけを filter に残し、年が重ならないシリーズの事物を外す", () => {
    const layer = selectionCircleLayerIn({
      currentWindow: WINDOW,
      loci: lociOf(
        locusOf("selected", 120, 140),
        locusOf("contemporary", 150, 250),
        locusOf("apart", 150, 200),
      ),
      selectedSeries: SELECTED,
      contemporarySeries: [CONTEMPORARY],
    });

    expect(layer.filter).toEqual([
      "in",
      ["get", "id"],
      ["literal", ["selected", "contemporary"]],
    ]);
  });

  it("選択中のシリーズが時期を持たなければ、どの事物も filter に残さない", () => {
    const layer = selectionCircleLayerIn({
      currentWindow: WINDOW,
      loci: lociOf(locusOf("okane", 120, 140), locusOf("other", 120, 140)),
      selectedSeries: seriesOf("okane", TIME_RANGE_UNTIMED),
      contemporarySeries: [seriesOf("other", { start: 120, end: 140 })],
    });

    expect(layer.filter).toEqual(["in", ["get", "id"], ["literal", []]]);
  });

  it("選択中のシリーズの事物と、年が重なるシリーズの事物を、選択の無いときと別の色で塗り分ける", () => {
    const layer = selectionCircleLayerIn({
      currentWindow: WINDOW,
      loci: lociOf(),
      selectedSeries: SELECTED,
      contemporarySeries: [CONTEMPORARY],
    });

    expect(layer.paint?.["circle-color"]).toEqual([
      "match",
      ["get", "seriesId"],
      "selected",
      MAP_COLORS.selected,
      MAP_COLORS.contemporary,
    ]);
    expect(MAP_COLORS.contemporary).not.toBe(MAP_COLORS.point);
    expect(MAP_COLORS.selected).not.toBe(MAP_COLORS.point);
  });

  it("選択が無ければ、seriesCircleLayerIn の円をそのまま返す", () => {
    const loci = lociOf(locusOf("inside", 120, 140));

    const layer = selectionCircleLayerIn({
      currentWindow: WINDOW,
      loci,
      selectedSeries: null,
      contemporarySeries: [],
    });

    expect(layer).toEqual(seriesCircleLayerIn(WINDOW, loci));
  });

  it("id は SERIES_CIRCLE_LAYER から変えず、クリックとホバーの対象のレイヤのままにする", () => {
    const layer = selectionCircleLayerIn({
      currentWindow: WINDOW,
      loci: lociOf(),
      selectedSeries: SELECTED,
      contemporarySeries: [],
    });

    expect(layer.id).toBe(SERIES_CIRCLE_LAYER.id);
  });
});
