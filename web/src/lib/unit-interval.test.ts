/**
 * 0 以上 1 以下の値を扱う計算を見る。
 */

import { describe, expect, it } from "vitest";
import { clampUnit } from "@/lib/unit-interval";

describe("clampUnit", () => {
  it("0 以上 1 以下の値は、そのまま返す", () => {
    expect(clampUnit(0)).toBe(0);
    expect(clampUnit(0.25)).toBe(0.25);
    expect(clampUnit(1)).toBe(1);
  });

  it("0 未満の値は 0 に、1 を超える値は 1 に収める", () => {
    expect(clampUnit(-0.5)).toBe(0);
    expect(clampUnit(1.5)).toBe(1);
  });
});
