/**
 * 一覧パネルの区画の分け方を見る。
 *
 * 相手は現物でなく手で置いた最小の組み合わせである。
 * 窓と事物の重なりの計算そのものは `@/lib/map/layers/shared.test.ts` と `@/lib/era/window.test.ts` が持つ。
 */

import { describe, expect, it } from "vitest";
import type { CurrentWindow } from "@/lib/era/window";
import type { MapLocusCollection, MapLocusFeature } from "@/lib/map/loci";
import {
  selectionPanelSectionsOf,
  seriesPanelSectionsOf,
} from "@/lib/map/series-panel";
import {
  ANCHOR_UNLOCATED,
  type Series,
  TIME_RANGE_UNTIMED,
} from "@/lib/schema/series";

/** シリーズのうち、区画の分け方に関わる欄。 */
type SeriesFixture = Pick<Series, "id" | "anchor" | "season" | "timeRange">;

/** 残りの欄を埋めて、スキーマの通るシリーズにする。 */
function seriesOf(fixture: SeriesFixture): Series {
  return {
    title: fixture.id,
    region: "ヨーロッパ",
    links: {},
    tags: ["概念史"],
    ...fixture,
  };
}

/** `series` の代表点を、`series` の年を写した事物として 1 件作る。 */
function anchorOf(series: Series): MapLocusFeature {
  if (series.timeRange === TIME_RANGE_UNTIMED) {
    throw new Error(`fixture のシリーズ ${series.id} が時期を持たない`);
  }

  return {
    type: "Feature",
    geometry: { type: "Point", coordinates: [0, 0] },
    properties: {
      id: series.anchor,
      seriesId: series.id,
      name: series.anchor,
      timeStart: series.timeRange.start,
      timeEnd: series.timeRange.end,
    },
  };
}

/** `series` の代表点を地図へ渡す形の全件にする。 */
function lociOf(...series: Series[]): MapLocusCollection {
  return { type: "FeatureCollection", features: series.map(anchorOf) };
}

/** 紀元前 500 年から紀元前 300 年までのカレントウィンドウ。 */
const WINDOW: CurrentWindow = { start: -500, end: -300 };

const SPARTA = seriesOf({
  id: "sparta",
  anchor: "sparta-city",
  season: 2,
  timeRange: { start: -900, end: -200 },
});

const ROUSHI = seriesOf({
  id: "roushi",
  anchor: "chu",
  season: 30,
  timeRange: { start: -571, end: -471 },
});

const TEISEI_ROMA = seriesOf({
  id: "teisei-roma",
  anchor: "roma",
  season: 66,
  timeRange: { start: -27, end: 476 },
});

const OKANE = seriesOf({
  id: "okane-no-rekishi",
  anchor: ANCHOR_UNLOCATED,
  season: 12,
  timeRange: TIME_RANGE_UNTIMED,
});

/**
 * 年を持つ位置なしのシリーズ。
 * 年はカレントウィンドウと重ならない。
 */
const SEPPUKU = seriesOf({
  id: "seppuku",
  anchor: ANCHOR_UNLOCATED,
  season: 40,
  timeRange: { start: 988, end: 1868 },
});

describe("seriesPanelSectionsOf", () => {
  it("カレントウィンドウと重なる事物を持つシリーズだけを地図の区画に入れる", () => {
    const { onMap } = seriesPanelSectionsOf({
      seriesList: [SPARTA, TEISEI_ROMA],
      loci: lociOf(SPARTA, TEISEI_ROMA),
      currentWindow: WINDOW,
    });

    expect(onMap).toEqual([SPARTA]);
  });

  it("地図の区画を timeRange の start の昇順に並べる", () => {
    const { onMap } = seriesPanelSectionsOf({
      seriesList: [ROUSHI, SPARTA],
      loci: lociOf(ROUSHI, SPARTA),
      currentWindow: WINDOW,
    });

    expect(onMap).toEqual([SPARTA, ROUSHI]);
  });

  it("位置なしのシリーズは、時期を持たなくても年がカレントウィンドウと重ならなくても、別区画に入る", () => {
    const { unlocated } = seriesPanelSectionsOf({
      seriesList: [SPARTA, OKANE, SEPPUKU],
      loci: lociOf(SPARTA),
      currentWindow: WINDOW,
    });

    expect(unlocated).toEqual([OKANE, SEPPUKU]);
  });

  it("位置なしのシリーズを地図の区画に入れない", () => {
    const { onMap } = seriesPanelSectionsOf({
      seriesList: [SPARTA, OKANE, SEPPUKU],
      loci: lociOf(SPARTA),
      currentWindow: WINDOW,
    });

    expect(onMap).toEqual([SPARTA]);
  });
});

describe("selectionPanelSectionsOf", () => {
  it("地図の区画に、選択中のシリーズを先頭に置き、年が重なるシリーズを渡された順で続ける", () => {
    const { onMap } = selectionPanelSectionsOf({
      seriesList: [SPARTA, ROUSHI, TEISEI_ROMA],
      loci: lociOf(SPARTA, ROUSHI, TEISEI_ROMA),
      currentWindow: { start: -571, end: -471 },
      selectedSeries: ROUSHI,
      contemporarySeries: [SPARTA],
    });

    expect(onMap).toEqual([ROUSHI, SPARTA]);
  });

  it("年が重なるシリーズでも、地図に事物が出ていなければ地図の区画に入れない", () => {
    const { onMap } = selectionPanelSectionsOf({
      seriesList: [ROUSHI],
      loci: lociOf(ROUSHI),
      currentWindow: { start: -571, end: -471 },
      selectedSeries: ROUSHI,
      contemporarySeries: [SPARTA],
    });

    expect(onMap).toEqual([ROUSHI]);
  });

  it("選択中のシリーズが時期を持たなければ、地図の区画を空にし、位置なしの区画は変えない", () => {
    const sections = selectionPanelSectionsOf({
      seriesList: [SPARTA, OKANE],
      loci: lociOf(SPARTA),
      currentWindow: WINDOW,
      selectedSeries: OKANE,
      contemporarySeries: [],
    });

    expect(sections).toEqual({ onMap: [], unlocated: [OKANE] });
  });

  it("選択が無ければ、seriesPanelSectionsOf の区画をそのまま返す", () => {
    const input = {
      seriesList: [ROUSHI, SPARTA, OKANE],
      loci: lociOf(ROUSHI, SPARTA),
      currentWindow: WINDOW,
    };

    expect(
      selectionPanelSectionsOf({
        ...input,
        selectedSeries: null,
        contemporarySeries: [],
      }),
    ).toEqual(seriesPanelSectionsOf(input));
  });
});
