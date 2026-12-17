/**
 * シリーズ側の値が事物へ正しく写るかを見る。
 *
 * 相手は現物でなく手で置いた最小の組み合わせである。
 * 見たいのは写しの規則で、`catalog/` の中身が規則を満たすかは `tests/catalog.test.ts` が持つ。
 */

import { describe, expect, it } from "vitest";
import {
  findAnchorLocus,
  getPlaceName,
  lociForSeries,
  toMapLoci,
} from "@/lib/map/loci";
import {
  type Locus,
  type LocusCollection,
  TIME_RANGE_OF_SERIES,
} from "@/lib/schema/locus";
import {
  ANCHOR_UNLOCATED,
  type Series,
  type SeriesList,
  TIME_RANGE_UNTIMED,
} from "@/lib/schema/series";

/** シリーズのうち、写しの規則に関わる欄。 */
type SeriesFixture = Pick<Series, "id" | "anchor" | "season" | "timeRange">;

/** 残りの欄を埋めて、スキーマの通るシリーズにする。 */
function toSeries(fixture: SeriesFixture): Series {
  return {
    title: fixture.id,
    region: "ヨーロッパ",
    links: {},
    tags: ["集団"],
    ...fixture,
  };
}

/** 事物を、座標を問わない 1 点として並べる。 */
function lociOf(...propertiesList: Locus["properties"][]): LocusCollection {
  return {
    type: "FeatureCollection",
    features: propertiesList.map((properties) => ({
      type: "Feature",
      geometry: { type: "Point", coordinates: [0, 0] },
      properties,
    })),
  };
}

const SERIES: SeriesList = [
  toSeries({
    id: "sparta",
    anchor: "sparta-city",
    season: 2,
    timeRange: { start: -900, end: -200 },
  }),
  toSeries({
    id: "sekai-sandai-shukyo",
    anchor: "mecca",
    season: 7,
    timeRange: { start: -560, end: 632 },
  }),
  toSeries({
    id: "okane-no-rekishi",
    anchor: ANCHOR_UNLOCATED,
    season: 12,
    timeRange: { start: -600, end: 2020 },
  }),
];

const SPARTA_CITY: Locus["properties"] = {
  id: "sparta-city",
  seriesId: "sparta",
  timeRange: TIME_RANGE_OF_SERIES,
  name: "スパルタ",
};

const MECCA: Locus["properties"] = {
  id: "mecca",
  seriesId: "sekai-sandai-shukyo",
  timeRange: TIME_RANGE_OF_SERIES,
  name: "メッカ",
};

describe("toMapLoci", () => {
  it("properties を鍵の 2 欄・地名・年の 2 欄だけにする", () => {
    const { features } = toMapLoci(lociOf(SPARTA_CITY), SERIES);

    expect(features[0].properties).toEqual({
      id: "sparta-city",
      seriesId: "sparta",
      name: "スパルタ",
      timeStart: -900,
      timeEnd: -200,
    });
  });

  it("代表点の年をシリーズの timeRange から解決する", () => {
    const { features } = toMapLoci(lociOf(SPARTA_CITY), SERIES);

    expect(features[0].properties).toMatchObject({
      timeStart: -900,
      timeEnd: -200,
    });
  });

  it("年を書いた事物はその年を持つ", () => {
    const siege: Locus["properties"] = {
      id: "sparta-siege",
      seriesId: "sparta",
      timeRange: { start: -431, end: -404 },
      name: "スパルタ",
    };

    const { features } = toMapLoci(lociOf(siege), SERIES);

    expect(features[0].properties).toMatchObject({
      timeStart: -431,
      timeEnd: -404,
    });
  });

  it("位置なしのシリーズは現れない", () => {
    const { features } = toMapLoci(lociOf(SPARTA_CITY, MECCA), SERIES);

    expect(features.map(({ properties }) => properties.seriesId)).not.toContain(
      "okane-no-rekishi",
    );
  });

  it("geometry を書き換えない", () => {
    const loci = lociOf(SPARTA_CITY);

    const { features } = toMapLoci(loci, SERIES);

    expect(features[0].geometry).toEqual(loci.features[0].geometry);
  });

  it("seriesId の指す先が無ければ投げる", () => {
    const orphan: Locus["properties"] = {
      id: "nowhere",
      seriesId: "missing-series",
      timeRange: TIME_RANGE_OF_SERIES,
      name: "どこにも無い地点",
    };

    expect(() => toMapLoci(lociOf(orphan), SERIES)).toThrow("missing-series");
  });

  it("指す先のシリーズが時期を持たなければ投げる", () => {
    const untimed = toSeries({
      id: "sekai-sandai-shukyo",
      anchor: ANCHOR_UNLOCATED,
      season: 7,
      timeRange: TIME_RANGE_UNTIMED,
    });

    expect(() => toMapLoci(lociOf(MECCA), [untimed])).toThrow(
      "sekai-sandai-shukyo",
    );
  });
});

describe("findAnchorLocus", () => {
  it("シリーズの anchor が指す事物を返す", () => {
    const loci = toMapLoci(lociOf(MECCA, SPARTA_CITY), SERIES);

    expect(findAnchorLocus(loci, SERIES[0])?.properties.id).toBe("sparta-city");
  });

  it("代表点の地名を properties.name に持つ", () => {
    const loci = toMapLoci(lociOf(MECCA, SPARTA_CITY), SERIES);

    expect(findAnchorLocus(loci, SERIES[0])?.properties.name).toBe("スパルタ");
  });

  it("位置なしのシリーズには null を返す", () => {
    const loci = toMapLoci(lociOf(MECCA, SPARTA_CITY), SERIES);

    expect(findAnchorLocus(loci, SERIES[2])).toBeNull();
  });
});

describe("getPlaceName", () => {
  it("シリーズの代表点の地名を返し、位置なしのシリーズには null を返す", () => {
    const loci = toMapLoci(lociOf(MECCA, SPARTA_CITY), SERIES);

    expect(getPlaceName(loci, SERIES[0])).toBe("スパルタ");
    expect(getPlaceName(loci, SERIES[2])).toBeNull();
  });
});

describe("lociForSeries", () => {
  it("series のどれかを seriesId に持つ事物だけを残す", () => {
    const loci = toMapLoci(lociOf(SPARTA_CITY, MECCA), SERIES);

    const { features } = lociForSeries(loci, [SERIES[1]]);

    expect(features.map(({ properties }) => properties.id)).toEqual(["mecca"]);
  });

  it("series が空なら、事物を 1 件も残さない", () => {
    const loci = toMapLoci(lociOf(SPARTA_CITY, MECCA), SERIES);

    expect(lociForSeries(loci, []).features).toEqual([]);
  });
});
