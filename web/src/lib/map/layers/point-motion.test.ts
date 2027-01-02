/**
 * 点の動きは経過時間から値を求める純関数なので、決まった時刻の値を見る。
 * 値を地図へ毎フレーム設定する配線は `@/components/map/motion/use-point-motion` のテストが見る。
 */

import { describe, expect, it } from "vitest";
import {
  easeTap,
  getCoreRadius,
  pulseRingAt,
  releaseScaleAt,
  SELECTED_CORE_SCALE,
  tapScaleAt,
} from "@/lib/map/layers/point-motion";
import { SELECTED_SERIES_RING_LAYER } from "@/lib/map/layers/selected-series-ring";
import { SERIES_CIRCLE_LAYER } from "@/lib/map/layers/shared";
import { MOTION_TOKENS } from "@/lib/motion/tokens";

const CORE_RADIUS = Number(SERIES_CIRCLE_LAYER.paint?.["circle-radius"]);
const RING_RADIUS = Number(SELECTED_SERIES_RING_LAYER.paint?.["circle-radius"]);

describe("easeTap", () => {
  it("始まりで 0、終わりで 1 を返す", () => {
    expect(easeTap(0)).toBeCloseTo(0);
    expect(easeTap(1)).toBeCloseTo(1);
  });

  it("前半で大きく進む", () => {
    expect(easeTap(0.3)).toBeGreaterThan(0.6);
  });
});

describe("tapScaleAt", () => {
  it("1 倍から始まり、途中で 1 倍より縮む", () => {
    expect(tapScaleAt(0)).toBeCloseTo(1);
    expect(tapScaleAt(MOTION_TOKENS["duration-tap"] * 0.3)).toBeLessThan(1);
  });

  it("時間を過ぎたら、選択中の倍率で止まる", () => {
    expect(tapScaleAt(MOTION_TOKENS["duration-tap"])).toBeCloseTo(
      SELECTED_CORE_SCALE,
    );
    expect(tapScaleAt(MOTION_TOKENS["duration-tap"] * 3)).toBeCloseTo(
      SELECTED_CORE_SCALE,
    );
  });
});

describe("releaseScaleAt", () => {
  it("始めるときの倍率から始まり、時間を過ぎたら 1 倍で止まる", () => {
    const durationMs = MOTION_TOKENS["duration-release"];

    expect(releaseScaleAt(0, 1.6)).toBeCloseTo(1.6);
    expect(releaseScaleAt(durationMs, 1.6)).toBeCloseTo(1);
    expect(releaseScaleAt(durationMs * 3, 1.6)).toBeCloseTo(1);
  });
});

describe("pulseRingAt", () => {
  it("静止した輪の半径と不透明度から始まり、広がりながら薄くなる", () => {
    const start = pulseRingAt(0);
    const middle = pulseRingAt(MOTION_TOKENS["duration-pulse"] / 2);

    expect(start.radius).toBeCloseTo(RING_RADIUS);
    expect(start.opacity).toBe(
      SELECTED_SERIES_RING_LAYER.paint?.["circle-stroke-opacity"],
    );
    expect(middle.radius).toBeGreaterThan(start.radius);
    expect(middle.opacity).toBeLessThan(start.opacity);
  });

  it("周期ごとに同じ値を繰り返す", () => {
    const elapsed = MOTION_TOKENS["duration-pulse"] * 0.4;

    expect(pulseRingAt(elapsed + MOTION_TOKENS["duration-pulse"])).toEqual(
      pulseRingAt(elapsed),
    );
  });
});

describe("getCoreRadius", () => {
  it("選択も外したシリーズも無ければ、一定の半径を返す", () => {
    expect(getCoreRadius({ selectedSeriesId: null, selectedScale: 1 })).toBe(
      CORE_RADIUS,
    );
  });

  it("選択中のシリーズの芯だけを倍率どおりに大きくする", () => {
    expect(
      getCoreRadius({ selectedSeriesId: "sparta", selectedScale: 1.3 }),
    ).toEqual([
      "match",
      ["get", "seriesId"],
      "sparta",
      CORE_RADIUS * 1.3,
      CORE_RADIUS,
    ]);
  });

  it("外したシリーズの芯を、選択中のシリーズと別の倍率で描く", () => {
    expect(
      getCoreRadius({
        selectedSeriesId: "sparta",
        selectedScale: 0.8,
        previousSeriesId: "athens",
        previousScale: 1.1,
      }),
    ).toEqual([
      "match",
      ["get", "seriesId"],
      "sparta",
      CORE_RADIUS * 0.8,
      "athens",
      CORE_RADIUS * 1.1,
      CORE_RADIUS,
    ]);
  });

  it("外したシリーズが選択中のシリーズと同じなら、選択中の倍率だけを使う", () => {
    expect(
      getCoreRadius({
        selectedSeriesId: "sparta",
        selectedScale: 1.3,
        previousSeriesId: "sparta",
        previousScale: 1,
      }),
    ).toEqual([
      "match",
      ["get", "seriesId"],
      "sparta",
      CORE_RADIUS * 1.3,
      CORE_RADIUS,
    ]);
  });
});
