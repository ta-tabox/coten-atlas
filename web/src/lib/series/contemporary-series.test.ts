/**
 * 選択中のシリーズと年が重なるシリーズの選び方と並べる順を見る。
 *
 * テストの入力は `catalog/series.json` の現物でなく、手で置いた最小のシリーズの組み合わせにする。
 */

import { describe, expect, it } from "vitest";
import {
  ANCHOR_UNLOCATED,
  type Series,
  TIME_RANGE_UNTIMED,
} from "@/lib/schema/series";
import {
  getAdjacentSeries,
  getContemporarySeries,
  getShownSeries,
} from "@/lib/series/contemporary-series";

/** `id` のシリーズを、`timeRange` の年で 1 件作る。 */
function getSeries<TimeRange extends Series["timeRange"]>(
  id: string,
  timeRange: TimeRange,
): Series & { timeRange: TimeRange } {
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

/** `seriesList` から `origin` と年が重なるシリーズの id を、並んだ順に返す。 */
function getContemporaryIds(seriesList: Series[], origin: Series): string[] {
  return getContemporarySeries(seriesList, origin).map(({ id }) => id);
}

const ORIGIN = getSeries("origin", { start: 1800, end: 1849 });

describe("getContemporarySeries", () => {
  it("選択中の期間を丸ごと覆う長いシリーズより、期間のほぼ同じシリーズを先に並べる", () => {
    const ottoman = getSeries("ottoman", { start: 1299, end: 1922 });
    const peer = getSeries("peer", { start: 1810, end: 1850 });

    expect(getContemporaryIds([ottoman, peer, ORIGIN], ORIGIN)).toEqual([
      "peer",
      "ottoman",
    ]);
  });

  it("重なりの割合が同じシリーズは、全件の並び順を保つ", () => {
    const first = getSeries("first", { start: 1775, end: 1824 });
    const second = getSeries("second", { start: 1825, end: 1874 });

    expect(getContemporaryIds([second, first], ORIGIN)).toEqual([
      "second",
      "first",
    ]);
  });

  it("端の年だけを共有するシリーズも、重なるシリーズとして返す", () => {
    const touching = getSeries("touching", { start: 1849, end: 1900 });

    expect(getContemporaryIds([touching], ORIGIN)).toEqual(["touching"]);
  });

  it("選択中のシリーズが時期を持たなければ、空配列を返す", () => {
    const untimed = getSeries("okane", TIME_RANGE_UNTIMED);
    const timed = getSeries("timed", { start: 1800, end: 1849 });

    expect(getContemporarySeries([timed], untimed)).toEqual([]);
  });

  it("選択が無ければ、空配列を返す", () => {
    const timed = getSeries("timed", { start: 1800, end: 1849 });

    expect(getContemporarySeries([timed], null)).toEqual([]);
  });

  it("年が重なるシリーズが無ければ、空配列を返す", () => {
    const apart = getSeries("apart", { start: 1850, end: 1900 });
    const untimed = getSeries("okane", TIME_RANGE_UNTIMED);

    expect(getContemporarySeries([apart, untimed, ORIGIN], ORIGIN)).toEqual([]);
  });
});

describe("getShownSeries", () => {
  it("選択中のシリーズを先頭に、年が重なるシリーズを渡された順で続ける", () => {
    const first = getSeries("first", { start: 1810, end: 1850 });
    const second = getSeries("second", { start: 1299, end: 1922 });

    expect(
      getShownSeries({ series: ORIGIN, contemporarySeries: [first, second] }),
    ).toEqual([ORIGIN, first, second]);
  });

  it("選択中のシリーズが時期を持たなければ、空配列を返す", () => {
    const untimed = getSeries("okane", TIME_RANGE_UNTIMED);

    expect(
      getShownSeries({ series: untimed, contemporarySeries: [ORIGIN] }),
    ).toEqual([]);
  });
});

describe("getAdjacentSeries", () => {
  function getAdjacentIds(seriesList: Series[], origin: Series | null) {
    const { before, after } = getAdjacentSeries(seriesList, origin);

    return { before: before?.id ?? null, after: after?.id ?? null };
  }

  it("前に終わるシリーズだけがあれば、最も近いものを before に返し after は null にする", () => {
    const far = getSeries("far", { start: 1000, end: 1100 });
    const near = getSeries("near", { start: 1500, end: 1700 });

    expect(getAdjacentIds([far, near, ORIGIN], ORIGIN)).toEqual({
      before: "near",
      after: null,
    });
  });

  it("後に始まるシリーズだけがあれば、最も近いものを after に返し before は null にする", () => {
    const far = getSeries("far", { start: 2000, end: 2010 });
    const near = getSeries("near", { start: 1900, end: 1990 });

    expect(getAdjacentIds([far, near, ORIGIN], ORIGIN)).toEqual({
      before: null,
      after: "near",
    });
  });

  it("前後の両方にあれば、それぞれ最も近いものを返す", () => {
    const early = getSeries("early", { start: 1000, end: 1700 });
    const nearBefore = getSeries("nearBefore", { start: 1700, end: 1799 });
    const nearAfter = getSeries("nearAfter", { start: 1850, end: 1900 });
    const late = getSeries("late", { start: 1950, end: 2000 });

    expect(
      getAdjacentIds([early, late, nearAfter, nearBefore], ORIGIN),
    ).toEqual({ before: "nearBefore", after: "nearAfter" });
  });

  it("年が重なるシリーズは前後の候補にしない", () => {
    const overlapping = getSeries("overlapping", { start: 1790, end: 1810 });
    const touching = getSeries("touching", { start: 1849, end: 1900 });
    const earlier = getSeries("earlier", { start: 1500, end: 1600 });

    expect(getAdjacentIds([overlapping, touching, earlier], ORIGIN)).toEqual({
      before: "earlier",
      after: null,
    });
  });

  it("距離が同じシリーズは、全件の並び順で先のものを返す", () => {
    const first = getSeries("first", { start: 1700, end: 1799 });
    const second = getSeries("second", { start: 1600, end: 1799 });

    expect(getAdjacentIds([first, second], ORIGIN).before).toBe("first");
  });

  it("選択中のシリーズ自身と時期を持たないシリーズは候補にしない", () => {
    const untimed = getSeries("untimed", TIME_RANGE_UNTIMED);

    expect(getAdjacentIds([ORIGIN, untimed], ORIGIN)).toEqual({
      before: null,
      after: null,
    });
  });

  it("選択が無いか時期を持たなければ、両方 null を返す", () => {
    const untimed = getSeries("untimed", TIME_RANGE_UNTIMED);
    const other = getSeries("other", { start: 1000, end: 1100 });

    expect(getAdjacentIds([other], null)).toEqual({
      before: null,
      after: null,
    });
    expect(getAdjacentIds([other, untimed], untimed)).toEqual({
      before: null,
      after: null,
    });
  });
});
