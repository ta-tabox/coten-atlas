/**
 * 年表の表示位置を求める計算を見る。
 */

import { describe, expect, it } from "vitest";
import { getBarSpan, listYearTicks } from "@/lib/series/timeline-bar";

const FRAME = { start: 1800, end: 1899 };

describe("getBarSpan", () => {
  it("枠と同じ範囲は、左端 0・幅 1 を返す", () => {
    expect(getBarSpan(FRAME, FRAME)).toEqual({ left: 0, width: 1 });
  });

  it("枠の内側の範囲は、年数に比例した左端と幅を返す", () => {
    expect(getBarSpan({ start: 1825, end: 1849 }, FRAME)).toEqual({
      left: 0.25,
      width: 0.25,
    });
  });

  it("枠の左へはみ出す範囲は、左端を 0 で切る", () => {
    expect(getBarSpan({ start: 1700, end: 1849 }, FRAME)).toEqual({
      left: 0,
      width: 0.5,
    });
  });

  it("枠の右へはみ出す範囲は、右端を 1 で切る", () => {
    expect(getBarSpan({ start: 1850, end: 2000 }, FRAME)).toEqual({
      left: 0.5,
      width: 0.5,
    });
  });

  it("枠の両側へはみ出す範囲は、左端 0・幅 1 を返す", () => {
    expect(getBarSpan({ start: 1000, end: 2000 }, FRAME)).toEqual({
      left: 0,
      width: 1,
    });
  });

  it("枠と重ならない範囲は、幅 0 を返す", () => {
    expect(getBarSpan({ start: 1000, end: 1100 }, FRAME).width).toBe(0);
    expect(getBarSpan({ start: 1900, end: 2000 }, FRAME).width).toBe(0);
  });

  it("1 年だけの範囲も、幅を持つ", () => {
    expect(getBarSpan({ start: 1800, end: 1800 }, FRAME).width).toBe(0.01);
  });
});

describe("listYearTicks", () => {
  /** `start` から `end` までの枠に置く目盛りの年を返す。 */
  function getTickYears(start: number, end: number): number[] {
    return listYearTicks({ start, end }).map(({ year }) => year);
  }

  it("期間の長さに合わせて、4 本以下に収まる最も細かい刻みを選ぶ", () => {
    expect(getTickYears(1534, 1582)).toEqual([1550, 1560, 1570]);
    expect(getTickYears(988, 1868)).toEqual([1200, 1400, 1600]);
    expect(getTickYears(1914, 1918)).toEqual([1915, 1916, 1917]);
  });

  it("紀元前の期間も、切りのよい年に古い順で置く", () => {
    expect(getTickYears(-356, -323)).toEqual([-350, -340, -330]);
  });

  it("目盛りの左端は、枠の年数に対する割合で返す", () => {
    expect(listYearTicks({ start: 1801, end: 1900 })[0]).toEqual({
      year: 1820,
      left: 0.19,
    });
  });

  it("枠の両端からちょうど 15% の年には置き、1 年でも端に近い年には置かない", () => {
    // 1820 年は、1805 年から 15 年目、1806 年から 14 年目に当たる。
    expect(getTickYears(1805, 1904)).toEqual([1820, 1840, 1860, 1880]);
    expect(getTickYears(1806, 1905)).toEqual([1840, 1860, 1880]);

    // 1880 年は、1795 年から 85 年目、1794 年から 86 年目に当たる。
    expect(getTickYears(1795, 1894)).toEqual([1820, 1840, 1860, 1880]);
    expect(getTickYears(1794, 1893)).toEqual([1820, 1840, 1860]);
  });

  it("両端の年の間に置ける年が無ければ、空配列を返す", () => {
    expect(getTickYears(1904, 1905)).toEqual([]);
    expect(getTickYears(1904, 1904)).toEqual([]);
  });
});
