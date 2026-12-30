import { act, renderHook } from "@testing-library/react";
import type { MapRef, ViewStateChangeEvent } from "react-map-gl/maplibre";
import { describe, expect, it } from "vitest";
import { useClusters } from "@/components/map/layers/use-clusters";
import type { MapLocusCollection } from "@/lib/map/loci";

/** 緯度 50 度、経度 `longitude` にある、`seriesId` のシリーズの事物 `id` を 1 件作る。 */
function locusAt(id: string, seriesId: string, longitude: number) {
  return {
    type: "Feature" as const,
    geometry: {
      type: "Point" as const,
      coordinates: [longitude, 50] as [number, number],
    },
    properties: { id, seriesId, name: id, timeStart: 1900, timeEnd: 1950 },
  };
}

/** 地図の無い参照で、クラスターの現れる・消える動きは始まらない。 */
const mapRef = { current: null as MapRef | null };

/** 初期のズームで 12px 以内に重なる 2 点と、離れた 1 点。 */
const LOCI: MapLocusCollection = {
  type: "FeatureCollection",
  features: [
    locusAt("a", "sa", 10),
    locusAt("b", "sb", 10.5),
    locusAt("c", "sc", 60),
  ],
};

/** 3 件の事物の色で、値は結果に関わらない。 */
const COLORS = ["a", "b", "c"].map((id) => ({ id, color: "#000" }));

/** ズームが `zoom` で止まったときの、地図のイベントを作る。 */
function zoomEndAt(zoom: number): ViewStateChangeEvent {
  return { viewState: { zoom } } as unknown as ViewStateChangeEvent;
}

describe("useClusters", () => {
  it("重なった事物をクラスターにまとめ、単独の円で描く事物の色からクラスターに入った事物を除く", () => {
    const { result } = renderHook(() =>
      useClusters({
        mapRef,
        loci: LOCI,
        locusColors: COLORS,
        selectedSeriesId: null,
        initialZoom: 1.6,
      }),
    );

    expect(result.current.clusters.map(({ locusIds }) => locusIds)).toEqual([
      ["a", "b"],
    ]);
    expect(result.current.singleLocusColors.map(({ id }) => id)).toEqual(["c"]);
  });

  it("選択中のシリーズの事物は、重なっていてもクラスターにまとめず単独の円に残す", () => {
    const { result } = renderHook(() =>
      useClusters({
        mapRef,
        loci: LOCI,
        locusColors: COLORS,
        selectedSeriesId: "sa",
        initialZoom: 1.6,
      }),
    );

    expect(result.current.clusters).toEqual([]);
    expect(result.current.singleLocusColors).toHaveLength(3);
  });

  it("ズームが止まる前に初期のズームが変わると、変わった後のズームでクラスターを組み直す", () => {
    const { result, rerender } = renderHook(
      ({ initialZoom }) =>
        useClusters({
          mapRef,
          loci: LOCI,
          locusColors: COLORS,
          selectedSeriesId: null,
          initialZoom,
        }),
      { initialProps: { initialZoom: 1.6 } },
    );

    rerender({ initialZoom: 10 });

    expect(result.current.clusters).toEqual([]);
  });

  it("ズームが止まって離れて見える大きさになると、クラスターをほどく", () => {
    const { result } = renderHook(() =>
      useClusters({
        mapRef,
        loci: LOCI,
        locusColors: COLORS,
        selectedSeriesId: null,
        initialZoom: 1.6,
      }),
    );

    act(() => result.current.updateZoom(zoomEndAt(10)));

    expect(result.current.clusters).toEqual([]);
  });
});
