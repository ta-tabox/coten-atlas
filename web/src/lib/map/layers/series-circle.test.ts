/**
 * レイヤ定義は宣言的なデータなので、描画でなく定義を見る。
 * jsdom に WebGL は無く、描いた結果を確かめる手立てがこの層に無い（docs/HARNESS.md「1. 検証の層構造」）。
 */

import { describe, expect, it } from "vitest";
import { type CurrentWindow, fadeOf, overlapRatio } from "@/lib/era/window";
import {
  coreRadiusOf,
  SELECTED_CORE_SCALE,
} from "@/lib/map/layers/point-motion";
import { withPresenceScale } from "@/lib/map/layers/point-presence";
import {
  circleLayerOf,
  dotColorOf,
  SELECTED_ABOVE_CLUSTER_LAYER_IDS,
  selectedCircleLayersAboveClusterOf,
  selectionCircleLayerIn,
  selectionCircleLayerOf,
  seriesCircleLayerIn,
  underlayLayerOf,
  unselectedCircleLayerOf,
  withoutSeries,
} from "@/lib/map/layers/series-circle";
import {
  HALO_WIDTH,
  MAP_COLORS,
  SERIES_CIRCLE_LAYER,
  SERIES_UNDERLAY_LAYER,
} from "@/lib/map/layers/shared";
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

describe("dotColorOf", () => {
  it("濃い事物を MAP_COLORS.dot で塗る", () => {
    expect(dotColorOf(1)).toBe(MAP_COLORS.dot);
    expect(dotColorOf(2 / 3)).toBe(MAP_COLORS.dot);
  });

  it('中ほどの濃さの事物を MAP_COLORS["dot-mid"] で塗る', () => {
    expect(dotColorOf(0.5)).toBe(MAP_COLORS["dot-mid"]);
    expect(dotColorOf(1 / 3)).toBe(MAP_COLORS["dot-mid"]);
  });

  it('ごく薄い事物も消さず、MAP_COLORS["dot-faint"] で塗る', () => {
    expect(dotColorOf(0.01)).toBe(MAP_COLORS["dot-faint"]);
  });

  it("3 段の色はどれも不透明で、互いに違う", () => {
    const colors = [
      MAP_COLORS.dot,
      MAP_COLORS["dot-mid"],
      MAP_COLORS["dot-faint"],
    ];

    expect(colors.every((color) => /^#[0-9a-f]{6}$/.test(color))).toBe(true);
    expect(new Set(colors).size).toBe(3);
  });
});

describe("seriesCircleLayerIn", () => {
  it("事物ごとの窓との重なりから求めた濃さを、dotColorOf の色にする", () => {
    const inside = locusOf("inside", 120, 140);
    const edge = locusOf("edge", 190, 300);

    const layer = seriesCircleLayerIn(WINDOW, lociOf(inside, edge));

    expect(layer.paint?.["circle-color"]).toEqual([
      "match",
      ["get", "id"],
      "inside",
      MAP_COLORS.dot,
      "edge",
      dotColorOf(fadeOf(overlapRatio(WINDOW, { start: 190, end: 300 }))),
      MAP_COLORS.dot,
    ]);
  });

  it("円の不透明度を設定せず、どの事物も不透明な色で描く", () => {
    const layer = seriesCircleLayerIn(
      WINDOW,
      lociOf(locusOf("edge", 190, 300)),
    );

    expect(layer.paint?.["circle-opacity"]).toBeUndefined();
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

  it("窓と重なる事物が 1 件も無ければ、色を MAP_COLORS.dot にし、どの事物も filter に残さない", () => {
    const outside = locusOf("outside", 500, 600);

    const layer = seriesCircleLayerIn(WINDOW, lociOf(outside));

    expect(layer.paint?.["circle-color"]).toBe(MAP_COLORS.dot);
    expect(layer.filter).toEqual(["in", ["get", "id"], ["literal", []]]);
  });

  it("窓が動いて濃さの段が変わると circle-color が変わる", () => {
    const loci = lociOf(locusOf("partial", 190, 300));

    const before = seriesCircleLayerIn(WINDOW, loci);
    const after = seriesCircleLayerIn({ start: 150, end: 250 }, loci);

    expect(after.paint?.["circle-color"]).not.toEqual(
      before.paint?.["circle-color"],
    );
  });

  it("色の遷移を 0 にする", () => {
    const layer = seriesCircleLayerIn(WINDOW, lociOf());

    expect(layer.paint?.["circle-color-transition"]).toEqual({
      duration: 0,
    });
  });

  it("id と半径と白い縁は SERIES_CIRCLE_LAYER から変えない", () => {
    const layer = seriesCircleLayerIn(WINDOW, lociOf());

    expect(layer.id).toBe(SERIES_CIRCLE_LAYER.id);
    expect(layer.paint?.["circle-radius"]).toEqual(
      withPresenceScale(SERIES_CIRCLE_LAYER.paint?.["circle-radius"]),
    );
    expect(layer.paint?.["circle-stroke-width"]).toBe(HALO_WIDTH);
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

  it("選択中のシリーズの事物だけを選択の色で塗り、年が重なるシリーズの事物は選択の無いときと同じ段の色で塗る", () => {
    const layer = selectionCircleLayerIn({
      currentWindow: WINDOW,
      loci: lociOf(
        locusOf("selected", 120, 140),
        locusOf("contemporary", 190, 300),
      ),
      selectedSeries: SELECTED,
      contemporarySeries: [CONTEMPORARY],
    });

    expect(layer.paint?.["circle-color"]).toEqual([
      "match",
      ["get", "id"],
      "selected",
      MAP_COLORS.selected,
      "contemporary",
      dotColorOf(fadeOf(overlapRatio(WINDOW, { start: 190, end: 300 }))),
      MAP_COLORS.dot,
    ]);
  });

  it("選択中のシリーズの事物の白い縁を、年が重なるシリーズの事物より太くする", () => {
    const layer = selectionCircleLayerIn({
      currentWindow: WINDOW,
      loci: lociOf(),
      selectedSeries: SELECTED,
      contemporarySeries: [CONTEMPORARY],
    });
    const width = layer.paint?.["circle-stroke-width"];

    expect(width).toEqual([
      "match",
      ["get", "seriesId"],
      "selected",
      expect.any(Number),
      HALO_WIDTH,
    ]);
    expect(
      (width as [string, unknown, string, number, number])[3],
    ).toBeGreaterThan(HALO_WIDTH);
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

  it("選択中のシリーズの芯だけを、選択していない芯より大きく描く", () => {
    const layer = selectionCircleLayerIn({
      currentWindow: WINDOW,
      loci: lociOf(locusOf("selected", 120, 140)),
      selectedSeries: SELECTED,
      contemporarySeries: [CONTEMPORARY],
    });

    expect(layer.paint?.["circle-radius"]).toEqual(
      withPresenceScale(
        coreRadiusOf({
          selectedSeriesId: "selected",
          selectedScale: SELECTED_CORE_SCALE,
        }),
      ),
    );
  });
});

describe("selectionCircleLayerIn の描く順", () => {
  const SELECTED = seriesOf("selected", { start: 100, end: 200 });
  const CONTEMPORARY = seriesOf("contemporary", { start: 150, end: 250 });

  it("選択中のシリーズの事物を、重なった年が重なるシリーズの事物より後に描き、淡い円も同じ順にする", () => {
    const core = selectionCircleLayerIn({
      currentWindow: WINDOW,
      loci: lociOf(
        locusOf("selected", 120, 140),
        locusOf("contemporary", 150, 250),
      ),
      selectedSeries: SELECTED,
      contemporarySeries: [CONTEMPORARY],
    });

    expect(core.layout?.["circle-sort-key"]).toEqual([
      "match",
      ["get", "seriesId"],
      "selected",
      1,
      0,
    ]);
    expect(underlayLayerOf(core).layout).toEqual(core.layout);
  });

  it("選択が無ければ、描く順を決めない", () => {
    const core = selectionCircleLayerIn({
      currentWindow: WINDOW,
      loci: lociOf(locusOf("selected", 120, 140)),
      selectedSeries: null,
      contemporarySeries: [],
    });

    expect(core.layout).toBeUndefined();
    expect(underlayLayerOf(core)).not.toHaveProperty("layout");
  });
});

describe("underlayLayerOf", () => {
  const SELECTED = seriesOf("selected", { start: 100, end: 200 });
  const CONTEMPORARY = seriesOf("contemporary", { start: 150, end: 250 });

  it("芯と同じ filter と色で、芯より大きい半透明の円を描く", () => {
    const core = seriesCircleLayerIn(
      WINDOW,
      lociOf(locusOf("inside", 120, 140), locusOf("edge", 190, 300)),
    );

    const underlay = underlayLayerOf(core);

    expect(underlay.id).toBe(SERIES_UNDERLAY_LAYER.id);
    expect(underlay.filter).toEqual(core.filter);
    expect(underlay.paint?.["circle-color"]).toEqual(
      core.paint?.["circle-color"],
    );
    expect(underlay.paint?.["circle-radius"]).toEqual(
      withPresenceScale(SERIES_UNDERLAY_LAYER.paint?.["circle-radius"]),
    );
    expect(
      Number(SERIES_UNDERLAY_LAYER.paint?.["circle-radius"]),
    ).toBeGreaterThan(Number(SERIES_CIRCLE_LAYER.paint?.["circle-radius"]));
    expect(underlay.paint?.["circle-opacity"]).toBeGreaterThan(0);
    expect(underlay.paint?.["circle-opacity"]).toBeLessThan(1);
  });

  it("芯の濃さの段によらず、淡い円の不透明度を同じ値にする", () => {
    const underlay = underlayLayerOf(
      seriesCircleLayerIn(WINDOW, lociOf(locusOf("edge", 190, 300))),
    );

    expect(underlay.paint?.["circle-opacity"]).toBe(
      SERIES_UNDERLAY_LAYER.paint?.["circle-opacity"],
    );
  });

  it("選択モードでは、選択中のシリーズの淡い円を選択の色で塗り、芯と同じ事物だけを描く", () => {
    const core = selectionCircleLayerIn({
      currentWindow: WINDOW,
      loci: lociOf(
        locusOf("selected", 120, 140),
        locusOf("contemporary", 150, 250),
        locusOf("apart", 150, 200),
      ),
      selectedSeries: SELECTED,
      contemporarySeries: [CONTEMPORARY],
    });

    const underlay = underlayLayerOf(core);

    expect(underlay.filter).toEqual(core.filter);
    expect(underlay.paint?.["circle-color"]).toEqual([
      "match",
      ["get", "id"],
      "selected",
      MAP_COLORS.selected,
      "contemporary",
      dotColorOf(fadeOf(overlapRatio(WINDOW, { start: 150, end: 250 }))),
      MAP_COLORS.dot,
    ]);
  });
});

describe("selectedCircleLayersAboveClusterOf", () => {
  const locusColors = [
    { id: "a", color: MAP_COLORS.selected },
    { id: "b", color: MAP_COLORS.dot },
  ];

  it("選択中のシリーズの事物だけを描く filter を、芯と淡い円の両方に設定する", () => {
    const { core, underlay } = selectedCircleLayersAboveClusterOf({
      locusColors,
      selectedSeriesId: "a",
    });
    const expected = [
      "all",
      ["in", ["get", "id"], ["literal", ["a", "b"]]],
      ["==", ["get", "seriesId"], "a"],
    ];

    expect(core.filter).toEqual(expected);
    expect(underlay.filter).toEqual(expected);
  });

  it("元の芯と淡い円とは別の id で返し、選択が無いときも同じ id で返す", () => {
    const withSelection = selectedCircleLayersAboveClusterOf({
      locusColors,
      selectedSeriesId: "a",
    });
    const withoutSelection = selectedCircleLayersAboveClusterOf({
      locusColors,
      selectedSeriesId: null,
    });

    expect(withSelection.core.id).toBe(SELECTED_ABOVE_CLUSTER_LAYER_IDS.core);
    expect(withSelection.underlay.id).toBe(
      SELECTED_ABOVE_CLUSTER_LAYER_IDS.underlay,
    );
    expect(withoutSelection.core.id).toBe(
      SELECTED_ABOVE_CLUSTER_LAYER_IDS.core,
    );
    expect(withoutSelection.core.filter).toEqual([
      "all",
      ["in", ["get", "id"], ["literal", ["a", "b"]]],
      ["==", ["get", "seriesId"], ""],
    ]);
  });

  it("芯は選択中の事物を大きく描く半径を持つ", () => {
    const { core } = selectedCircleLayersAboveClusterOf({
      locusColors,
      selectedSeriesId: "a",
    });

    expect(core.paint?.["circle-radius"]).toEqual(
      selectionCircleLayerOf({ locusColors, selectedSeriesId: "a" }).paint?.[
        "circle-radius"
      ],
    );
  });
});

describe("withoutSeries", () => {
  const layer = circleLayerOf([{ id: "a", color: MAP_COLORS.dot }]);

  it("シリーズを指定すると、そのシリーズの事物を除く filter を足す", () => {
    expect(withoutSeries(layer, "s1").filter).toEqual([
      "all",
      layer.filter,
      ["!=", ["get", "seriesId"], "s1"],
    ]);
  });

  it("シリーズが null なら、レイヤをそのまま返す", () => {
    expect(withoutSeries(layer, null)).toBe(layer);
  });
});

describe("unselectedCircleLayerOf", () => {
  const locusColors = [
    { id: "a", color: MAP_COLORS.selected },
    { id: "b", color: MAP_COLORS.dot },
  ];

  it("選択中のシリーズの事物を除き、選択中の見た目（大きい芯・太い縁）は持たない", () => {
    const layer = unselectedCircleLayerOf({
      locusColors,
      selectedSeriesId: "a",
    });

    expect(layer.filter).toEqual([
      "all",
      ["in", ["get", "id"], ["literal", ["a", "b"]]],
      ["!=", ["get", "seriesId"], "a"],
    ]);
    expect(layer.layout).toBeUndefined();
    expect(layer.paint?.["circle-radius"]).toEqual(
      circleLayerOf(locusColors).paint?.["circle-radius"],
    );
  });

  it("選択が無いときは、circleLayerOf の円をそのまま返す", () => {
    expect(
      unselectedCircleLayerOf({ locusColors, selectedSeriesId: null }),
    ).toEqual(circleLayerOf(locusColors));
  });
});
