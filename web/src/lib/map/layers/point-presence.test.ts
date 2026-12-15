import { describe, expect, it } from "vitest";
import {
  APPEAR_RING_MS,
  appearRingAt,
  appearScaleAt,
  disappearScaleAt,
  getPresenceChange,
  PRESENCE_STATE,
  withPresenceScale,
} from "@/lib/map/layers/point-presence";
import { MOTION_TOKENS } from "@/lib/motion/tokens";

describe("getPresenceChange", () => {
  it("前の描画に無かった事物の id を現れる対象に、前の描画にあって今の描画に無い事物の id を消える対象に返す", () => {
    expect(getPresenceChange(["sparta", "athens"], ["athens", "rome"])).toEqual(
      {
        appearingIds: ["rome"],
        disappearingIds: ["sparta"],
      },
    );
  });

  it("前の描画と今の描画が同じ事物なら、どちらの対象も空にする", () => {
    expect(getPresenceChange(["sparta"], ["sparta"])).toEqual({
      appearingIds: [],
      disappearingIds: [],
    });
  });

  it("前の描画が空なら、今の描画の事物をすべて現れる対象にする", () => {
    expect(getPresenceChange([], ["sparta", "athens"])).toEqual({
      appearingIds: ["sparta", "athens"],
      disappearingIds: [],
    });
  });
});

describe("appearScaleAt と disappearScaleAt", () => {
  const duration = MOTION_TOKENS["duration-tap"];

  it("現れる点は大きさ 0 から広がり始め、動き終えると本来の大きさになる", () => {
    expect(appearScaleAt(0)).toBeCloseTo(0);
    expect(appearScaleAt(duration / 2)).toBeGreaterThan(0);
    expect(appearScaleAt(duration / 2)).toBeLessThan(1);
    expect(appearScaleAt(duration * 2)).toBeCloseTo(1);
  });

  it("消える点は本来の大きさから縮み始め、動き終えると大きさ 0 になる", () => {
    expect(disappearScaleAt(0)).toBeCloseTo(1);
    expect(disappearScaleAt(duration / 2)).toBeLessThan(1);
    expect(disappearScaleAt(duration * 2)).toBeCloseTo(0);
  });
});

describe("appearRingAt", () => {
  it("輪は時間とともに外へ広がりながら薄れ、動き終えると見えなくなる", () => {
    const start = appearRingAt(0);
    const middle = appearRingAt(APPEAR_RING_MS / 2);

    expect(middle.scale).toBeGreaterThan(start.scale);
    expect(middle.opacity).toBeLessThan(start.opacity);
    expect(appearRingAt(APPEAR_RING_MS).opacity).toBe(0);
  });
});

describe("withPresenceScale", () => {
  it("半径の式に、事物ごとの倍率を乗じ、倍率の無い事物は 1 倍にする", () => {
    expect(withPresenceScale(6)).toEqual([
      "*",
      6,
      ["coalesce", ["feature-state", PRESENCE_STATE.scale], 1],
    ]);
  });
});
