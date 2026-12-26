/**
 * 待ち時間付きのイージングを、待ち時間の内側と外側の進み具合で見る。
 */

import { describe, expect, it } from "vitest";
import { getDelayedEasing } from "@/lib/map/camera-easing";
import { EASE, getCubicBezier } from "@/lib/motion/cubic-bezier";

describe("getDelayedEasing", () => {
  const easing = getDelayedEasing(400, 1200);

  it("待ち時間の間は、進み具合を 0 のままにする", () => {
    expect(easing(0)).toBe(0);
    expect(easing(400 / 1600)).toBe(0);
  });

  it("待ち時間の後は ease の曲線に沿って進み、終わりで 1 になる", () => {
    expect(easing(1000 / 1600)).toBeCloseTo(getCubicBezier(EASE)(0.5));
    expect(easing(1)).toBeCloseTo(1);
  });
});
