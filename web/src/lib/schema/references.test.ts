import { describe, expect, it } from "vitest";
import type { EpisodeCollection } from "@/lib/schema/episode";
import { ERA_END_PRESENT, type EraList } from "@/lib/schema/era";
import {
  type LocusCollection,
  type LocusTimeRange,
  TIME_RANGE_OF_SERIES,
} from "@/lib/schema/locus";
import {
  brokenAnchors,
  brokenLocusSeriesReferences,
  brokenSeriesReferences,
  lociOutsideSeriesTimeRange,
  seriesOutsideEraSpace,
} from "@/lib/schema/references";
import {
  ANCHOR_UNLOCATED,
  type CatalogSeries,
  type CatalogSeriesList,
  SERIES_END_PRESENT,
  TIME_RANGE_UNTIMED,
} from "@/lib/schema/series";

/** 検査に要る欄（id・season・anchor・timeRange）だけを差し替えたシリーズ一覧を作る。 */
function seriesListOf(
  ...entries: {
    id: string;
    season?: number;
    anchor?: string;
    timeRange?: CatalogSeries["timeRange"];
  }[]
): CatalogSeriesList {
  return entries.map(({ id, season, anchor, timeRange }) => ({
    id,
    title: id,
    anchor: anchor ?? `${id}-anchor`,
    timeRange: timeRange ?? { start: -900, end: -200 },
    region: "ヨーロッパ",
    season,
    links: {},
    tags: ["集団"],
  }));
}

/** 検査に要る欄（id・seriesId・timeRange）だけを差し替えた事物の全件を作る。 */
function lociOf(
  ...entries: { id: string; seriesId: string; timeRange?: LocusTimeRange }[]
): LocusCollection {
  return {
    type: "FeatureCollection",
    features: entries.map(({ id, seriesId, timeRange }) => ({
      type: "Feature",
      geometry: { type: "Point", coordinates: [22.43, 37.07] },
      properties: {
        id,
        seriesId,
        timeRange: timeRange ?? TIME_RANGE_OF_SERIES,
        name: id,
      },
    })),
  };
}

/** 検査に要る欄（start と end）だけを差し替えた era の列を作る。 */
function eraListOf(
  ...spans: { start: number; end: number | typeof ERA_END_PRESENT }[]
): EraList {
  return spans.map((span, index) => ({
    id: `era-${index}`,
    label: `era-${index}`,
    start: span.start,
    end: span.end,
  }));
}

/** 検査に要る欄（guid・season・seriesId）だけを差し替えた episodes.json 相当を作る。 */
function episodeCollectionOf(
  ...entries: { guid: string; season: number | null; seriesId: string | null }[]
): EpisodeCollection {
  return {
    syncedAt: "2026-08-19T22:00:00Z",
    episodes: entries.map(({ guid, season, seriesId }) => ({
      guid,
      title: guid,
      pubDate: "2026-08-19T21:00:00Z",
      season,
      seriesId,
      links: {},
    })),
  };
}

describe("brokenSeriesReferences", () => {
  it("実在するシリーズの id と season を指していれば空", () => {
    const problems = brokenSeriesReferences(
      episodeCollectionOf({ guid: "a", season: 2, seriesId: "sparta" }),
      seriesListOf({ id: "sparta", season: 2 }),
    );

    expect(problems).toEqual([]);
  });

  it("season の無い回が season の無いシリーズを指していれば空", () => {
    const problems = brokenSeriesReferences(
      episodeCollectionOf({ guid: "a", season: null, seriesId: "sparta" }),
      seriesListOf({ id: "sparta" }),
    );

    expect(problems).toEqual([]);
  });

  it("season の無い回が season を持つシリーズを指していれば名指す", () => {
    const problems = brokenSeriesReferences(
      episodeCollectionOf({ guid: "a", season: null, seriesId: "sparta" }),
      seriesListOf({ id: "sparta", season: 2 }),
    );

    expect(problems).toEqual([expect.stringContaining("sparta")]);
  });

  it("どのシリーズにも無い seriesId を名指す", () => {
    const problems = brokenSeriesReferences(
      episodeCollectionOf({ guid: "a", season: 2, seriesId: "athens" }),
      seriesListOf({ id: "sparta", season: 2 }),
    );

    expect(problems).toEqual([expect.stringContaining("athens")]);
  });

  it("seriesId の指すシリーズと season が食い違えば名指す", () => {
    const problems = brokenSeriesReferences(
      episodeCollectionOf({ guid: "a", season: 3, seriesId: "sparta" }),
      seriesListOf({ id: "sparta", season: 2 }),
    );

    expect(problems).toEqual([expect.stringContaining("食い違う")]);
  });

  it("未割当の回は見ない", () => {
    const problems = brokenSeriesReferences(
      episodeCollectionOf({ guid: "a", season: 99, seriesId: null }),
      seriesListOf({ id: "sparta", season: 2 }),
    );

    expect(problems).toEqual([]);
  });
});

describe("seriesOutsideEraSpace", () => {
  /** -1000 に始まり、末尾が終わっていない 2 区間の era 空間。 */
  const openEnded = eraListOf(
    { start: -1000, end: 550 },
    { start: 550, end: ERA_END_PRESENT },
  );

  /** -1000 に始まり 1450 で終わる、閉じた 2 区間の era 空間。 */
  const closed = eraListOf(
    { start: -1000, end: 550 },
    { start: 550, end: 1450 },
  );

  /** `openEnded` の末尾の era の右端に置く年。 */
  const presentEnd = 2026;

  it("era 空間に収まる timeRange なら空", () => {
    const problems = seriesOutsideEraSpace({
      series: seriesListOf({ id: "sparta", season: 2 }),
      eras: openEnded,
      presentEnd,
    });

    expect(problems).toEqual([]);
  });

  it("両端が era 空間の両端と同じ年なら収まっていると見る（timeRange は閉区間）", () => {
    const problems = seriesOutsideEraSpace({
      series: seriesListOf({
        id: "whole",
        season: 3,
        timeRange: { start: -1000, end: presentEnd },
      }),
      eras: openEnded,
      presentEnd,
    });

    expect(problems).toEqual([]);
  });

  it("最初の era の start より前へはみ出す timeRange を名指す", () => {
    const problems = seriesOutsideEraSpace({
      series: seriesListOf({
        id: "primordial",
        season: 4,
        timeRange: { start: -1003, end: -900 },
      }),
      eras: openEnded,
      presentEnd,
    });

    expect(problems).toEqual([expect.stringContaining("primordial")]);
  });

  it("現在まで続くシリーズを、末尾の era が終わっていなければ通し、終わっていれば名指す", () => {
    const series = seriesListOf({
      id: "ongoing",
      season: 6,
      timeRange: { start: 1400, end: SERIES_END_PRESENT },
    });

    expect(
      seriesOutsideEraSpace({ series, eras: openEnded, presentEnd }),
    ).toEqual([]);
    expect(seriesOutsideEraSpace({ series, eras: closed, presentEnd })).toEqual(
      [expect.stringContaining("ongoing")],
    );
  });

  it("末尾の era が終わっていなければ、presentEnd より後ろへはみ出す timeRange を名指す", () => {
    const problems = seriesOutsideEraSpace({
      series: seriesListOf({
        id: "future",
        season: 5,
        timeRange: { start: 2000, end: presentEnd + 1 },
      }),
      eras: openEnded,
      presentEnd,
    });

    expect(problems).toEqual([expect.stringContaining("future")]);
  });

  it("末尾の era の end が年なら、その年より後ろへはみ出す timeRange を名指す", () => {
    const problems = seriesOutsideEraSpace({
      series: seriesListOf({
        id: "late",
        season: 6,
        timeRange: { start: 1400, end: 1451 },
      }),
      eras: closed,
      presentEnd,
    });

    expect(problems).toEqual([expect.stringContaining("late")]);
  });

  it("末尾の era の end が年なら、その年で終わる timeRange は収まっていると見る", () => {
    const problems = seriesOutsideEraSpace({
      series: seriesListOf({
        id: "edge",
        season: 7,
        timeRange: { start: 1400, end: 1450 },
      }),
      eras: closed,
      presentEnd,
    });

    expect(problems).toEqual([]);
  });

  it("timeRange が時期を持たない値のシリーズは見ない", () => {
    const problems = seriesOutsideEraSpace({
      series: seriesListOf({
        id: "okane",
        season: 12,
        anchor: ANCHOR_UNLOCATED,
        timeRange: TIME_RANGE_UNTIMED,
      }),
      eras: closed,
      presentEnd,
    });

    expect(problems).toEqual([]);
  });
});

describe("brokenAnchors", () => {
  it("anchor が自分の事物を指していれば空", () => {
    const problems = brokenAnchors(
      seriesListOf({ id: "sparta", season: 2, anchor: "sparta-city" }),
      lociOf({ id: "sparta-city", seriesId: "sparta" }),
    );

    expect(problems).toEqual([]);
  });

  it("anchor が指す事物がどこにも無ければ名指す", () => {
    const problems = brokenAnchors(
      seriesListOf({ id: "sparta", season: 2, anchor: "sparta-city" }),
      lociOf(),
    );

    expect(problems).toEqual([expect.stringContaining("sparta-city")]);
  });

  it("anchor が別のシリーズの事物を指していれば名指す", () => {
    const problems = brokenAnchors(
      seriesListOf({ id: "sparta", season: 2, anchor: "athens-city" }),
      lociOf({ id: "athens-city", seriesId: "athens" }),
    );

    expect(problems).toEqual([expect.stringContaining("athens")]);
  });

  it("代表点の timeRange に年が書かれていれば名指す", () => {
    const problems = brokenAnchors(
      seriesListOf({ id: "sparta", season: 2, anchor: "sparta-city" }),
      lociOf({
        id: "sparta-city",
        seriesId: "sparta",
        timeRange: { start: -404, end: -371 },
      }),
    );

    expect(problems).toEqual([expect.stringContaining(TIME_RANGE_OF_SERIES)]);
  });

  it("位置なしのシリーズが事物を持たなければ空", () => {
    const problems = brokenAnchors(
      seriesListOf({ id: "okane", season: 12, anchor: ANCHOR_UNLOCATED }),
      lociOf({ id: "sparta-city", seriesId: "sparta" }),
    );

    expect(problems).toEqual([]);
  });

  it("位置なしのシリーズが事物を持てば名指す", () => {
    const problems = brokenAnchors(
      seriesListOf({ id: "okane", season: 12, anchor: ANCHOR_UNLOCATED }),
      lociOf({ id: "athens-agora", seriesId: "okane" }),
    );

    expect(problems).toEqual([expect.stringContaining("okane")]);
  });
});

describe("brokenLocusSeriesReferences", () => {
  it("seriesId が実在するシリーズを指していれば空", () => {
    const problems = brokenLocusSeriesReferences(
      lociOf({ id: "sparta-city", seriesId: "sparta" }),
      seriesListOf({ id: "sparta", season: 2 }),
    );

    expect(problems).toEqual([]);
  });

  it("どのシリーズにも無い seriesId を名指す", () => {
    const problems = brokenLocusSeriesReferences(
      lociOf({ id: "athens-city", seriesId: "athens" }),
      seriesListOf({ id: "sparta", season: 2 }),
    );

    expect(problems).toEqual([expect.stringContaining("athens")]);
  });
});

describe("lociOutsideSeriesTimeRange", () => {
  /** -900 から -200 までのシリーズ 1 件。 */
  const sparta = seriesListOf({ id: "sparta", season: 2 });

  it("シリーズの timeRange に収まる年なら空", () => {
    const problems = lociOutsideSeriesTimeRange(
      lociOf({
        id: "sparta-city",
        seriesId: "sparta",
        timeRange: { start: -404, end: -371 },
      }),
      sparta,
    );

    expect(problems).toEqual([]);
  });

  it("両端が一致していても収まっていると見る（timeRange は閉区間）", () => {
    const problems = lociOutsideSeriesTimeRange(
      lociOf({
        id: "sparta-city",
        seriesId: "sparta",
        timeRange: { start: -900, end: -200 },
      }),
      sparta,
    );

    expect(problems).toEqual([]);
  });

  it("シリーズより後ろへはみ出す年を名指す", () => {
    const problems = lociOutsideSeriesTimeRange(
      lociOf({
        id: "sparta-city",
        seriesId: "sparta",
        timeRange: { start: -404, end: 146 },
      }),
      sparta,
    );

    expect(problems).toEqual([expect.stringContaining("sparta-city")]);
  });

  it("現在まで続くシリーズでは、始まりより前の年だけを名指す", () => {
    const problems = lociOutsideSeriesTimeRange(
      lociOf(
        {
          id: "stanford",
          seriesId: "thiel",
          timeRange: { start: 1985, end: 1992 },
        },
        {
          id: "frankfurt",
          seriesId: "thiel",
          timeRange: { start: 1960, end: 1967 },
        },
      ),
      seriesListOf({
        id: "thiel",
        timeRange: { start: 1967, end: SERIES_END_PRESENT },
      }),
    );

    expect(problems).toEqual([expect.stringContaining("frankfurt")]);
  });

  it("シリーズと一致する印を置いた事物は見ない", () => {
    const problems = lociOutsideSeriesTimeRange(
      lociOf({ id: "sparta-city", seriesId: "sparta" }),
      sparta,
    );

    expect(problems).toEqual([]);
  });

  it("seriesId の指す先が無い事物は見ない", () => {
    const problems = lociOutsideSeriesTimeRange(
      lociOf({
        id: "athens-city",
        seriesId: "athens",
        timeRange: { start: -3000, end: -2000 },
      }),
      sparta,
    );

    expect(problems).toEqual([]);
  });

  it("timeRange が時期を持たない値のシリーズの事物は見ない", () => {
    const problems = lociOutsideSeriesTimeRange(
      lociOf({
        id: "lydia",
        seriesId: "okane",
        timeRange: { start: -600, end: -546 },
      }),
      seriesListOf({
        id: "okane",
        season: 12,
        anchor: ANCHOR_UNLOCATED,
        timeRange: TIME_RANGE_UNTIMED,
      }),
    );

    expect(problems).toEqual([]);
  });
});
