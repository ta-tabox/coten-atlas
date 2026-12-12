import { describe, expect, it } from "vitest";
import {
  clusterCollectionOf,
  clusterLociOf,
  parseClusterSeriesIds,
} from "@/lib/map/clusters";
import { locusColorsOf } from "@/lib/map/layers/series-circle";
import type { MapLocusCollection } from "@/lib/map/loci";

/** ズーム 5 で `CANDIDATE_DISTANCE_PX` 以内に重なる 2 点と、遠い 1 点。 */
function locusAt(
  id: string,
  seriesId: string,
  longitude: number,
  years: [number, number] = [1900, 1950],
) {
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

const LOCI: MapLocusCollection = {
  type: "FeatureCollection",
  features: [
    locusAt("a", "sa", 10),
    locusAt("b", "sb", 10.1),
    locusAt("c", "sc", 20),
  ],
};

const ALL = new Set(["a", "b", "c"]);

describe("clusterLociOf", () => {
  it("12px 以内の 2 点を 1 つのクラスターにまとめ、遠い点はまとめない", () => {
    const clusters = clusterLociOf({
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
      clusterLociOf({
        loci: LOCI,
        shownLocusIds: ALL,
        unclusteredSeriesId: null,
        zoom: 9,
      }),
    ).toEqual([]);
  });

  it("選択中のシリーズの点は、重なっていてもまとめない", () => {
    expect(
      clusterLociOf({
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
        locusAt("in1", "s1", 10, [1900, 1950]),
        locusAt("in2", "s2", 10.1, [1900, 1950]),
        locusAt("out", "s3", 10.05, [1000, 1100]),
      ],
    };
    const shownLocusIds = new Set(
      locusColorsOf({
        currentWindow: { start: 1909, end: 1931 },
        loci,
        selectedSeries: null,
        contemporarySeries: [],
      }).map(({ id }) => id),
    );

    const [cluster] = clusterLociOf({
      loci,
      shownLocusIds,
      unclusteredSeriesId: null,
      zoom: 5,
    });

    expect(cluster.locusIds).toEqual(["in1", "in2"]);
  });
});

describe("clusterCollectionOf", () => {
  it("クラスターの件数とシリーズの id を feature の properties に持たせ、読み戻せる", () => {
    const [feature] = clusterCollectionOf(
      clusterLociOf({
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
