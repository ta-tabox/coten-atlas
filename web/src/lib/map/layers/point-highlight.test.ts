import { describe, expect, it } from "vitest";
import {
  HIGHLIGHTED_SCALE,
  highlightScaleAt,
  unhighlightScaleAt,
} from "@/lib/map/layers/point-highlight";
import { SELECTED_CORE_SCALE } from "@/lib/map/layers/point-motion";
import { MOTION_TOKENS } from "@/lib/motion/tokens";

describe("highlightScaleAt", () => {
  it("始めるときの倍率から、落ち着く倍率を一度越えて大きくなり、動き終えた後は落ち着く倍率を保つ", () => {
    const scales = Array.from({ length: 65 }, (_, index) =>
      highlightScaleAt(index * 10, 1),
    );

    expect(scales[0]).toBeCloseTo(1);
    expect(Math.max(...scales)).toBeGreaterThan(HIGHLIGHTED_SCALE);
    expect(scales.at(-1)).toBeCloseTo(HIGHLIGHTED_SCALE);
    expect(highlightScaleAt(Number.POSITIVE_INFINITY, 1)).toBeCloseTo(
      HIGHLIGHTED_SCALE,
    );
  });

  it("落ち着く倍率は、選択中の芯の倍率より小さい", () => {
    expect(HIGHLIGHTED_SCALE).toBeLessThan(SELECTED_CORE_SCALE);
  });
});

describe("unhighlightScaleAt", () => {
  it("始めるときの倍率から 1 へ戻る", () => {
    expect(unhighlightScaleAt(0, 1.6)).toBeCloseTo(1.6);
    expect(
      unhighlightScaleAt(MOTION_TOKENS["duration-release"], 1.6),
    ).toBeCloseTo(1);
  });
});
