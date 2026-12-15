/**
 * 選択中のシリーズと年が重なるシリーズの選び方と並べる順を見る。
 *
 * テストの入力は `catalog/series.json` の現物でなく、手で置いた最小のシリーズの組み合わせにする。
 */

import { describe, expect, it } from "vitest";
import {
  getContemporarySeries,
  getShownSeries,
} from "@/lib/map/contemporary-series";
import {
  ANCHOR_UNLOCATED,
  type Series,
  TIME_RANGE_UNTIMED,
} from "@/lib/schema/series";

/** `id` のシリーズを、`timeRange` の年で 1 件作る。 */
function getSeries(id: string, timeRange: Series["timeRange"]): Series {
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

    expect(getShownSeries(ORIGIN, [first, second])).toEqual([
      ORIGIN,
      first,
      second,
    ]);
  });

  it("選択中のシリーズが時期を持たなければ、空配列を返す", () => {
    const untimed = getSeries("okane", TIME_RANGE_UNTIMED);

    expect(getShownSeries(untimed, [ORIGIN])).toEqual([]);
  });
});
