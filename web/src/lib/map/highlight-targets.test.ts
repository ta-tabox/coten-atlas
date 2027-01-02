import { describe, expect, it } from "vitest";
import type { LocusCluster } from "@/lib/map/clusters";
import { getHighlightTargets } from "@/lib/map/highlight-targets";
import { CLUSTER_SOURCE_ID } from "@/lib/map/layers/cluster";
import { SERIES_SOURCE_ID } from "@/lib/map/layers/shared";
import type { MapLocusCollection } from "@/lib/map/loci";

/** シリーズごとに 1 件ずつの、地図に渡す `Locus` の全件。 */
const LOCI: MapLocusCollection = {
  type: "FeatureCollection",
  features: ["sparta", "athens"].map((seriesId) => ({
    type: "Feature",
    geometry: { type: "Point", coordinates: [22, 37] },
    properties: {
      id: `${seriesId}-city`,
      seriesId,
      name: seriesId,
      timeStart: -900,
      timeEnd: -200,
    },
  })),
};

/** 2 件の事物をまとめたクラスター。 */
const CLUSTER: LocusCluster = {
  id: "athens-city|sparta-city",
  coordinates: [22, 37],
  locusIds: ["athens-city", "sparta-city"],
  seriesIds: ["athens", "sparta"],
};

describe("getHighlightTargets", () => {
  it("単独で描く点なら、そのシリーズの点だけを返す", () => {
    expect(
      getHighlightTargets({
        seriesId: "sparta",
        loci: LOCI,
        singleLocusIds: new Set(["sparta-city", "athens-city"]),
        clusters: [],
      }),
    ).toEqual([{ source: SERIES_SOURCE_ID, id: "sparta-city" }]);
  });

  it("点がクラスターに入っていれば、クラスターを返す", () => {
    expect(
      getHighlightTargets({
        seriesId: "sparta",
        loci: LOCI,
        singleLocusIds: new Set(),
        clusters: [CLUSTER],
      }),
    ).toEqual([{ source: CLUSTER_SOURCE_ID, id: CLUSTER.id }]);
  });

  it("クラスターから出て単独になった点なら、消えていく途中のクラスターでなく点を返す", () => {
    expect(
      getHighlightTargets({
        seriesId: "sparta",
        loci: LOCI,
        singleLocusIds: new Set(["sparta-city"]),
        clusters: [CLUSTER],
      }),
    ).toEqual([{ source: SERIES_SOURCE_ID, id: "sparta-city" }]);
  });

  it.each([
    { name: "シリーズの点が地図に描かれていなければ", seriesId: "sparta" },
    { name: "指しているカードが無ければ", seriesId: null },
  ])("$name空配列を返す", ({ seriesId }) => {
    expect(
      getHighlightTargets({
        seriesId,
        loci: LOCI,
        singleLocusIds: new Set(),
        clusters: [],
      }),
    ).toEqual([]);
  });
});
