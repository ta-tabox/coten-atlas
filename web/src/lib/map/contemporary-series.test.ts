/**
 * 選択中のシリーズと年が重なるシリーズの選び方と並べる順を見る。
 *
 * テストの入力は `catalog/series.json` の現物でなく、手で置いた最小のシリーズの組み合わせにする。
 */

import { describe, expect, it } from "vitest";
import {
  contemporarySeriesOf,
  shownSeriesOf,
} from "@/lib/map/contemporary-series";
import {
  ANCHOR_UNLOCATED,
  type Series,
  TIME_RANGE_UNTIMED,
} from "@/lib/schema/series";

/** `id` のシリーズを、`timeRange` の年で 1 件作る。 */
function seriesOf(id: string, timeRange: Series["timeRange"]): Series {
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
function contemporaryIdsOf(seriesList: Series[], origin: Series): string[] {
  return contemporarySeriesOf(seriesList, origin).map(({ id }) => id);
}

const ORIGIN = seriesOf("origin", { start: 1800, end: 1849 });

describe("contemporarySeriesOf", () => {
  it("選択中の期間を丸ごと覆う長いシリーズより、期間のほぼ同じシリーズを先に並べる", () => {
    const ottoman = seriesOf("ottoman", { start: 1299, end: 1922 });
    const peer = seriesOf("peer", { start: 1810, end: 1850 });

    expect(contemporaryIdsOf([ottoman, peer, ORIGIN], ORIGIN)).toEqual([
      "peer",
      "ottoman",
    ]);
  });

  it("重なりの割合が同じシリーズは、全件の並び順を保つ", () => {
    const first = seriesOf("first", { start: 1775, end: 1824 });
    const second = seriesOf("second", { start: 1825, end: 1874 });

    expect(contemporaryIdsOf([second, first], ORIGIN)).toEqual([
      "second",
      "first",
    ]);
  });

  it("端の年だけを共有するシリーズも、重なるシリーズとして返す", () => {
    const touching = seriesOf("touching", { start: 1849, end: 1900 });

    expect(contemporaryIdsOf([touching], ORIGIN)).toEqual(["touching"]);
  });

  it("選択中のシリーズが時期を持たなければ、空配列を返す", () => {
    const untimed = seriesOf("okane", TIME_RANGE_UNTIMED);
    const timed = seriesOf("timed", { start: 1800, end: 1849 });

    expect(contemporarySeriesOf([timed], untimed)).toEqual([]);
  });

  it("選択が無ければ、空配列を返す", () => {
    const timed = seriesOf("timed", { start: 1800, end: 1849 });

    expect(contemporarySeriesOf([timed], null)).toEqual([]);
  });

  it("年が重なるシリーズが無ければ、空配列を返す", () => {
    const apart = seriesOf("apart", { start: 1850, end: 1900 });
    const untimed = seriesOf("okane", TIME_RANGE_UNTIMED);

    expect(contemporarySeriesOf([apart, untimed, ORIGIN], ORIGIN)).toEqual([]);
  });
});

describe("shownSeriesOf", () => {
  it("選択中のシリーズを先頭に、年が重なるシリーズを渡された順で続ける", () => {
    const first = seriesOf("first", { start: 1810, end: 1850 });
    const second = seriesOf("second", { start: 1299, end: 1922 });

    expect(shownSeriesOf(ORIGIN, [first, second])).toEqual([
      ORIGIN,
      first,
      second,
    ]);
  });

  it("選択中のシリーズが時期を持たなければ、空配列を返す", () => {
    const untimed = seriesOf("okane", TIME_RANGE_UNTIMED);

    expect(shownSeriesOf(untimed, [ORIGIN])).toEqual([]);
  });
});
