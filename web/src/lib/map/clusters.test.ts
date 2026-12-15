import { describe, expect, it } from "vitest";
import {
  getClusterLoci,
  parseClusterSeriesIds,
  toClusterCollection,
} from "@/lib/map/clusters";
import { getLocusColors } from "@/lib/map/layers/series-circle";
import type { MapLocusCollection } from "@/lib/map/loci";

/**
 * 緯度 50 度、経度 `longitude` にある、`seriesId` のシリーズの事物 `id` を 1 件作る。
 * 年は `years` で、既定は 1900 年から 1950 年。
 */
function locusAt({
  id,
  seriesId,
  longitude,
  years = [1900, 1950],
}: {
  id: string;
  seriesId: string;
  longitude: number;
  years?: [number, number];
}) {
  return {
    type: "Feature" as const,
    geometry: {
      type: "Point" as const,
      coordinates: [longitude, 50] as [number, number],
    },
    properties: {
      id,
      seriesId,
      name: id,
      timeStart: years[0],
      timeEnd: years[1],
    },
  };
}

/** ズーム 5 で `CLUSTER_DISTANCE_PX` 以内に重なる 2 点と、遠い 1 点。 */
const LOCI: MapLocusCollection = {
  type: "FeatureCollection",
  features: [
    locusAt({ id: "a", seriesId: "sa", longitude: 10 }),
    locusAt({ id: "b", seriesId: "sb", longitude: 10.1 }),
    locusAt({ id: "c", seriesId: "sc", longitude: 20 }),
  ],
};

const ALL = new Set(["a", "b", "c"]);

describe("getClusterLoci", () => {
  it("12px 以内の 2 点を 1 つのクラスターにまとめ、遠い点はまとめない", () => {
    const clusters = getClusterLoci({
      loci: LOCI,
      shownLocusIds: ALL,
      unclusteredSeriesId: null,
      zoom: 5,
    });

    expect(clusters).toHaveLength(1);
    expect(clusters[0].locusIds).toEqual(["a", "b"]);
    expect(clusters[0].seriesIds).toEqual(["sa", "sb"]);
    expect(clusters[0].coordinates[0]).toBeCloseTo(10.05);
  });

  it("ズームを上げて 12px を超えて離れた点は、まとめない", () => {
    expect(
      getClusterLoci({
        loci: LOCI,
        shownLocusIds: ALL,
        unclusteredSeriesId: null,
        zoom: 9,
      }),
    ).toEqual([]);
  });

  it("選択中のシリーズの点は、重なっていてもまとめない", () => {
    expect(
      getClusterLoci({
        loci: LOCI,
        shownLocusIds: ALL,
        unclusteredSeriesId: "sa",
        zoom: 5,
      }),
    ).toEqual([]);
  });

  it("era スライダーの窓の外の点は、クラスターの数に入らない", () => {
    const loci: MapLocusCollection = {
      type: "FeatureCollection",
      features: [
        locusAt({
          id: "in1",
          seriesId: "s1",
          longitude: 10,
          years: [1900, 1950],
        }),
        locusAt({
          id: "in2",
          seriesId: "s2",
          longitude: 10.1,
          years: [1900, 1950],
        }),
        locusAt({
          id: "out",
          seriesId: "s3",
          longitude: 10.05,
          years: [1000, 1100],
        }),
      ],
    };
    const shownLocusIds = new Set(
      getLocusColors({
        currentWindow: { start: 1909, end: 1931 },
        loci,
        selectedSeries: null,
        contemporarySeries: [],
      }).map(({ id }) => id),
    );

    const [cluster] = getClusterLoci({
      loci,
      shownLocusIds,
      unclusteredSeriesId: null,
      zoom: 5,
    });

    expect(cluster.locusIds).toEqual(["in1", "in2"]);
  });
});

describe("toClusterCollection", () => {
  it("クラスターの件数とシリーズの id を feature の properties に持たせ、読み戻せる", () => {
    const [feature] = toClusterCollection(
      getClusterLoci({
        loci: LOCI,
        shownLocusIds: ALL,
        unclusteredSeriesId: null,
        zoom: 5,
      }),
    ).features;

    expect(feature.properties.count).toBe(2);
    expect(parseClusterSeriesIds(feature.properties.seriesIds)).toEqual([
      "sa",
      "sb",
    ]);
  });
});

describe("parseClusterSeriesIds", () => {
  it.each([undefined, 3, "x", "[1]", '{"a":1}'])(
    "文字列の配列として読めない値 %s は空配列にする",
    (value) => {
      expect(parseClusterSeriesIds(value)).toEqual([]);
    },
  );
});
