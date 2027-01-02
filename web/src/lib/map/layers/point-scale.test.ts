import { describe, expect, it } from "vitest";
import { HIGHLIGHT_SCALE_STATE } from "@/lib/map/layers/point-highlight";
import { PRESENCE_STATE } from "@/lib/map/layers/point-presence";
import { getScaledRadius } from "@/lib/map/layers/point-scale";

describe("getScaledRadius", () => {
  it("半径の式に、現れる・消える動きと目立たせる動きの倍率を乗じ、倍率の無い事物は 1 倍にする", () => {
    expect(getScaledRadius(6)).toEqual([
      "*",
      6,
      ["coalesce", ["feature-state", PRESENCE_STATE.scale], 1],
      ["coalesce", ["feature-state", HIGHLIGHT_SCALE_STATE], 1],
    ]);
  });
});
