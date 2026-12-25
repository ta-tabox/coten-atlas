/**
 * MapLibre 本体は jsdom で描画できないので、`react-map-gl/maplibre` の `Source` と `Layer` をモックに差し替える。
 * 検証するのはカレントウィンドウと選択から組んだレイヤの定義と source の id を `Layer` へ渡すことであって、地図の描画ではない。
 * モックの `Source` は子へ `source` を入れないので、`source` の欠けは本物と同じくこのテストでも赤になる。
 *
 * カレントウィンドウと選択からレイヤを組む規則そのものは `@/lib/map/layers/` のレイヤごとのテストが検証する。
 */

import { render } from "@testing-library/react";
import type { ReactNode } from "react";
import type { LayerProps } from "react-map-gl/maplibre";
import { beforeEach, describe, expect, it, vi } from "vitest";
import SeriesLayers from "@/components/map/layers/SeriesLayers";
import type { CurrentWindow } from "@/lib/era/window";
import { CLUSTER_CIRCLE_LAYER } from "@/lib/map/layers/cluster";
import { LAYER_ORDER_BOUNDARIES } from "@/lib/map/layers/layer-order";
import {
  SELECTED_SERIES_RING_LAYER,
  selectedSeriesRingLayerIn,
} from "@/lib/map/layers/selected-series-ring";
import {
  getLocusColors,
  getSelectedCircleLayersAboveCluster,
  getUnderlayLayer,
  getUnselectedCircleLayer,
  SELECTED_ABOVE_CLUSTER_LAYER_IDS,
  seriesCircleLayerIn,
} from "@/lib/map/layers/series-circle";
import {
  SERIES_CIRCLE_LAYER,
  SERIES_SOURCE_ID,
  SERIES_UNDERLAY_LAYER,
} from "@/lib/map/layers/shared";
import type { MapLocusCollection } from "@/lib/map/loci";
import type { Series } from "@/lib/schema/series";

/** `react-map-gl/maplibre` の `Layer` と差し替えるモック関数で、受け取った props を記録して null を返す。 */
const layer = vi.hoisted(() => vi.fn<(props: LayerProps) => null>(() => null));

vi.mock("react-map-gl/maplibre", () => ({
  Source: ({ children }: { children: ReactNode }) => children,
  Layer: layer,
}));

/**
 * スパルタの代表点 1 件。
 * 年は紀元前 900 年から紀元前 200 年まで。
 */
const LOCI: MapLocusCollection = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      geometry: { type: "Point", coordinates: [22.43, 37.08] },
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

/** `LOCI` の事物が指すスパルタのシリーズ。 */
const SPARTA: Series = {
  id: "sparta",
  title: "スパルタ",
  season: 1,
  anchor: "sparta-city",
  timeRange: { start: -900, end: -200 },
  region: "ヨーロッパ",
  links: {},
  tags: ["古代ギリシア"],
};

/** スパルタの年に収まるカレントウィンドウ。 */
const WINDOW_INSIDE: CurrentWindow = { start: -500, end: -300 };

/** スパルタの終わりの年を跨ぐカレントウィンドウ。 */
const WINDOW_ACROSS_END: CurrentWindow = { start: -250, end: -150 };

/**
 * 直近のレンダリングで、id が `id` の Layer が受け取った props を返す。
 * 一度も受け取っていなければ throw する。
 */
function getLastLayerProps(id: string): LayerProps {
  const calls = layer.mock.calls.filter(([props]) => props.id === id);

  if (calls.length === 0) {
    throw new Error(`id が ${id} の Layer が描かれていない`);
  }

  const [props] = calls[calls.length - 1];

  return props;
}

describe("SeriesLayers", () => {
  beforeEach(() => {
    layer.mockClear();
  });

  it("下から、単独の点・クラスター・選択中の点の重ね描き・選択中の輪の順にレイヤを描く", () => {
    render(
      <SeriesLayers
        loci={LOCI}
        currentWindow={WINDOW_INSIDE}
        selectedSeries={SPARTA}
        clusters={[]}
        locusColors={[]}
      />,
    );
    const order = layer.mock.calls.map(([props]) => props.id);
    const indices = [
      SERIES_CIRCLE_LAYER.id,
      CLUSTER_CIRCLE_LAYER.id,
      SELECTED_ABOVE_CLUSTER_LAYER_IDS.core,
      SELECTED_SERIES_RING_LAYER.id,
    ].map((id) => order.indexOf(id));

    expect(indices).not.toContain(-1);
    expect(indices).toEqual([...indices].sort((x, y) => x - y));
  });

  it("境目のレイヤを、`beforeId` で指すどのレイヤよりも先に描く", () => {
    render(
      <SeriesLayers
        loci={LOCI}
        currentWindow={WINDOW_INSIDE}
        selectedSeries={SPARTA}
        clusters={[]}
        locusColors={[]}
      />,
    );
    const ids = layer.mock.calls.map(([props]) => props.id);

    expect(ids.slice(0, 2)).toEqual([
      LAYER_ORDER_BOUNDARIES.unselectedTop.id,
      LAYER_ORDER_BOUNDARIES.clusterTop.id,
    ]);
  });

  it("カレントウィンドウから組んだ円のレイヤを Layer へ渡す", () => {
    render(
      <SeriesLayers
        loci={LOCI}
        currentWindow={WINDOW_INSIDE}
        selectedSeries={null}
        clusters={[]}
        locusColors={getLocusColors({
          currentWindow: WINDOW_INSIDE,
          loci: LOCI,
          selectedSeries: null,
          contemporarySeries: [],
        })}
      />,
    );

    expect(getLastLayerProps(SERIES_CIRCLE_LAYER.id)).toEqual({
      ...seriesCircleLayerIn(WINDOW_INSIDE, LOCI),
      source: SERIES_SOURCE_ID,
      beforeId: LAYER_ORDER_BOUNDARIES.unselectedTop.id,
    });
  });

  it("カレントウィンドウが動くと、Layer へ渡す circle-color が変わる", () => {
    const { rerender } = render(
      <SeriesLayers
        loci={LOCI}
        currentWindow={WINDOW_INSIDE}
        selectedSeries={null}
        clusters={[]}
        locusColors={getLocusColors({
          currentWindow: WINDOW_INSIDE,
          loci: LOCI,
          selectedSeries: null,
          contemporarySeries: [],
        })}
      />,
    );
    const before = seriesCircleLayerIn(WINDOW_INSIDE, LOCI).paint?.[
      "circle-color"
    ];

    rerender(
      <SeriesLayers
        loci={LOCI}
        currentWindow={WINDOW_ACROSS_END}
        selectedSeries={null}
        clusters={[]}
        locusColors={getLocusColors({
          currentWindow: WINDOW_ACROSS_END,
          loci: LOCI,
          selectedSeries: null,
          contemporarySeries: [],
        })}
      />,
    );

    const after = seriesCircleLayerIn(WINDOW_ACROSS_END, LOCI).paint?.[
      "circle-color"
    ];

    expect(after).not.toEqual(before);
    expect(getLastLayerProps(SERIES_CIRCLE_LAYER.id)).toMatchObject({
      paint: { "circle-color": after },
    });
  });

  it("選択中のシリーズから組んだ輪のレイヤを Layer へ渡す", () => {
    render(
      <SeriesLayers
        loci={LOCI}
        currentWindow={WINDOW_INSIDE}
        selectedSeries={SPARTA}
        clusters={[]}
        locusColors={getLocusColors({
          currentWindow: WINDOW_INSIDE,
          loci: LOCI,
          selectedSeries: SPARTA,
          contemporarySeries: [],
        })}
      />,
    );

    expect(getLastLayerProps(SELECTED_SERIES_RING_LAYER.id)).toEqual({
      ...selectedSeriesRingLayerIn({
        currentWindow: WINDOW_INSIDE,
        loci: LOCI,
        selectedSeriesId: "sparta",
      }),
      source: SERIES_SOURCE_ID,
    });
  });

  it("シリーズを選んでいる間は、選択中のシリーズを除く円のレイヤと、選択中のシリーズだけの重ね描きのレイヤを Layer へ渡す", () => {
    render(
      <SeriesLayers
        loci={LOCI}
        currentWindow={WINDOW_INSIDE}
        selectedSeries={SPARTA}
        clusters={[]}
        locusColors={getLocusColors({
          currentWindow: WINDOW_INSIDE,
          loci: LOCI,
          selectedSeries: SPARTA,
          contemporarySeries: [],
        })}
      />,
    );

    const locusColors = getLocusColors({
      currentWindow: WINDOW_INSIDE,
      loci: LOCI,
      selectedSeries: SPARTA,
      contemporarySeries: [],
    });

    expect(getLastLayerProps(SERIES_CIRCLE_LAYER.id)).toEqual({
      ...getUnselectedCircleLayer({
        locusColors,
        selectedSeriesId: SPARTA.id,
      }),
      source: SERIES_SOURCE_ID,
      beforeId: LAYER_ORDER_BOUNDARIES.unselectedTop.id,
    });
    expect(getLastLayerProps(SELECTED_ABOVE_CLUSTER_LAYER_IDS.core)).toEqual({
      ...getSelectedCircleLayersAboveCluster({
        locusColors,
        selectedSeriesId: SPARTA.id,
      }).core,
      source: SERIES_SOURCE_ID,
    });
  });

  it("芯から写した淡い円のレイヤを、芯より先に Layer へ渡す", () => {
    render(
      <SeriesLayers
        loci={LOCI}
        currentWindow={WINDOW_INSIDE}
        selectedSeries={null}
        clusters={[]}
        locusColors={getLocusColors({
          currentWindow: WINDOW_INSIDE,
          loci: LOCI,
          selectedSeries: null,
          contemporarySeries: [],
        })}
      />,
    );

    const ids = layer.mock.calls.map(([props]) => props.id);

    expect(getLastLayerProps(SERIES_UNDERLAY_LAYER.id)).toEqual({
      ...getUnderlayLayer(seriesCircleLayerIn(WINDOW_INSIDE, LOCI)),
      source: SERIES_SOURCE_ID,
      beforeId: LAYER_ORDER_BOUNDARIES.unselectedTop.id,
    });
    expect(ids.indexOf(SERIES_UNDERLAY_LAYER.id)).toBeLessThan(
      ids.indexOf(SERIES_CIRCLE_LAYER.id),
    );
  });
});
