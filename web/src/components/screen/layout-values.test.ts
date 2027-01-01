/**
 * `getSeriesDetailValues` が、選択中のシリーズの地名・エピソード・関連するシリーズ・同じ時代のシリーズを一つの値にまとめるかを検証する。
 * 地名・エピソードの絞り込み・関連するシリーズと同じ時代のシリーズの選び方そのものは、`loci.test.ts`・`episodes.test.ts`・`related-series.test.ts`・`contemporary-series.test.ts` が検証する。
 */

import { describe, expect, it } from "vitest";
import { getSeriesDetailValues } from "@/components/screen/layout-values";
import { EPISODES_KIND, type EpisodesState } from "@/lib/episodes";
import { toMapLoci } from "@/lib/map/loci";
import type { Episode } from "@/lib/schema/episode";
import { TIME_RANGE_OF_SERIES } from "@/lib/schema/locus";
import type { SeriesList, TimedSeries } from "@/lib/schema/series";

/** `id`・`tags`・`timeRange` だけを変え、残りの欄をスキーマの通る値で埋めたシリーズを返す。 */
function toSeries(
  id: string,
  tags: string[],
  timeRange = { start: -500, end: -400 },
): TimedSeries {
  return {
    id,
    title: id,
    anchor: `${id}-city`,
    season: 1,
    timeRange,
    region: "ヨーロッパ",
    links: {},
    tags,
  };
}

/** `seriesId` のシリーズに割り当てた回を返す。 */
function toEpisode(guid: string, seriesId: string): Episode {
  return {
    guid,
    title: guid,
    pubDate: "2020-01-01T00:00:00.000Z",
    season: 1,
    seriesId,
    links: {},
  };
}

const SPARTA = toSeries("sparta", ["集団", "ペロポネソス"]);
const ATHENS = toSeries("athens", ["集団", "ペロポネソス"]);
const HANNIBAL = toSeries("hannibal", ["人物"], { start: -247, end: -183 });
const SERIES: SeriesList = [SPARTA, ATHENS, HANNIBAL];

const LOCI = toMapLoci(
  {
    type: "FeatureCollection",
    features: SERIES.map((series) => ({
      type: "Feature",
      geometry: { type: "Point", coordinates: [0, 0] },
      properties: {
        id: series.anchor,
        seriesId: series.id,
        timeRange: TIME_RANGE_OF_SERIES,
        name: `${series.id}の都`,
      },
    })),
  },
  SERIES,
);

const EPISODES: EpisodesState = {
  kind: EPISODES_KIND.loaded,
  episodes: [toEpisode("sparta-1", "sparta"), toEpisode("athens-1", "athens")],
};

describe("getSeriesDetailValues", () => {
  it("選択中のシリーズに、その代表点の地名・そのシリーズの回・関連するシリーズ・同じ時代のシリーズ・前後で最も近いシリーズを添えて返す", () => {
    const detail = getSeriesDetailValues({
      loci: LOCI,
      seriesList: SERIES,
      episodes: EPISODES,
      selection: { series: SPARTA, contemporarySeries: [ATHENS] },
    });

    expect(detail).toEqual({
      series: SPARTA,
      placeName: "spartaの都",
      episodes: {
        kind: EPISODES_KIND.loaded,
        episodes: [toEpisode("sparta-1", "sparta")],
      },
      relatedSeries: [{ series: ATHENS, sharedTags: ["ペロポネソス"] }],
      contemporarySeries: [ATHENS],
      contemporaryPlaceNames: new Map([["athens", "athensの都"]]),
      adjacentSeries: { before: null, after: HANNIBAL },
    });
  });

  it("選択が無ければ null を返す", () => {
    const detail = getSeriesDetailValues({
      loci: LOCI,
      seriesList: SERIES,
      episodes: EPISODES,
      selection: null,
    });

    expect(detail).toBeNull();
  });
});
