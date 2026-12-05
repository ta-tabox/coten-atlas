/**
 * 3 次ベジェ曲線のイージングを、始まりと終わりと既知の点で見る。
 */

import { describe, expect, it } from "vitest";
import { cubicBezierOf } from "@/lib/map/cubic-bezier";

describe("cubicBezierOf", () => {
  it("始まりで 0、終わりで 1 を返す", () => {
    const easing = cubicBezierOf([0.13, 0.91, 0.91, 1]);

    expect(easing(0)).toBeCloseTo(0);
    expect(easing(1)).toBeCloseTo(1);
  });

  it("直線の制御点なら、進み具合をそのまま返す", () => {
    const linear = cubicBezierOf([0, 0, 1, 1]);

    expect(linear(0.3)).toBeCloseTo(0.3);
  });
});
