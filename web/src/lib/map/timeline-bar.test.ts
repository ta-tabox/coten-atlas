/**
 * 年の範囲を横棒の左端と幅に直す計算を見る。
 */

import { describe, expect, it } from "vitest";
import { getBarSpan } from "@/lib/map/timeline-bar";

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
