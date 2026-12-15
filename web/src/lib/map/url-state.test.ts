/**
 * 地図の画面の状態とクエリ文字列の往復と、読めない値を既定の値にする読み方を見る。
 *
 * テストの入力は `catalog/` の現物でなく、手で置いた最小のシリーズと era の組み合わせにする。
 */

import { describe, expect, it } from "vitest";
import { yearToPosition } from "@/lib/era/scale";
import { getUrlState, type MapUrlRead, toUrlSearch } from "@/lib/map/url-state";
import type { EraList } from "@/lib/schema/era";
import {
  ANCHOR_UNLOCATED,
  type Series,
  TIME_RANGE_UNTIMED,
} from "@/lib/schema/series";

const SPARTA: Series = {
  id: "sparta",
  title: "スパルタ",
  season: 2,
  anchor: ANCHOR_UNLOCATED,
  timeRange: TIME_RANGE_UNTIMED,
  region: "ヨーロッパ",
  links: {},
  tags: ["集団"],
};

/** 最後の区間が終わっていない era の列。 */
const ERAS: EraList = [
  { id: "ancient", label: "古代", start: -800, end: 550 },
  { id: "modern", label: "近現代", start: 550, end: "present" },
];

const SCALE = { eras: ERAS, presentEnd: 2026 };

/** URL から読めなかったときに使う era の位置。 */
const FALLBACK = 0.25;

/** `search` を `SPARTA` だけのシリーズの全件と `SCALE` で読んだ状態と理由の文を返す。 */
function read(search: string): MapUrlRead {
  return getUrlState({
    search,
    seriesList: [SPARTA],
    scale: SCALE,
    fallbackEraPosition: FALLBACK,
  });
}

describe("toUrlSearch と getUrlState の往復", () => {
  it("選択中のシリーズを書いて読むと、同じ id を読み、era の位置は既定の値になる", () => {
    const search = toUrlSearch({ seriesId: "sparta", eraPosition: 0.9 }, SCALE);

    expect(search).toBe("?series=sparta");
    expect(read(search)).toEqual({
      state: { seriesId: "sparta", eraPosition: FALLBACK },
      warnings: [],
    });
  });

  it("選択が無い状態の era の位置を書いて読むと、同じ年の位置に戻る", () => {
    const state = {
      seriesId: null,
      eraPosition: yearToPosition({ year: 1850, ...SCALE }),
    };
    const search = toUrlSearch(state, SCALE);

    expect(search).toBe("?year=1850");
    expect(read(search)).toEqual({ state, warnings: [] });
  });
});

describe("getUrlState が読めない値", () => {
  it("シリーズの全件に無い id は、選択なしとして年を読み、id を読み捨てた理由を返す", () => {
    const { state, warnings } = read("?series=unknown&year=1850");

    expect(state).toEqual({
      seriesId: null,
      eraPosition: yearToPosition({ year: 1850, ...SCALE }),
    });
    expect(warnings).toEqual([expect.stringContaining('"unknown"')]);
  });

  it("シリーズの id も年も無いクエリは、era の位置を既定の値にし、理由を返さない", () => {
    expect(read("")).toEqual({
      state: { seriesId: null, eraPosition: FALLBACK },
      warnings: [],
    });
  });

  it.each([
    ["最初の era より前の年", "?year=-801"],
    ["最後の era の右端より後の年", "?year=2027"],
    ["整数でない年", "?year=1850.5"],
    ["数でない年", "?year=abc"],
    ["空の年", "?year="],
    ["空白だけの年", "?year=%20"],
  ])(
    "%s は、era の位置を既定の値にし、年を読み捨てた理由を返す",
    (_, search) => {
      const { state, warnings } = read(search);

      expect(state.eraPosition).toBe(FALLBACK);
      expect(warnings).toHaveLength(1);
    },
  );

  it("era の両端の年は範囲の内として読む", () => {
    expect(read("?year=-800").state.eraPosition).toBe(0);
    expect(read("?year=2026").state.eraPosition).toBe(1);
  });

  it("シリーズの id を読めたときは、年が範囲の内でも era の位置を読まず、年を読み捨てた理由を返す", () => {
    const { state, warnings } = read("?series=sparta&year=1850");

    expect(state.eraPosition).toBe(FALLBACK);
    expect(warnings).toEqual([expect.stringContaining('"1850"')]);
  });
});
