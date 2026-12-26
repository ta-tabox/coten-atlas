import { describe, expect, it } from "vitest";
import { canZoomIn, canZoomOut, type MapZoomState } from "@/lib/map/map-zoom";

/**
 * 縮小も拡大もできるズーム（3）にある、高さ 1024px の地図。
 * 世界の高さは、ズーム 1 でこの地図の高さと等しくなる。
 */
const STATE: MapZoomState = {
  zoom: 3,
  minZoom: -2,
  maxZoom: 10,
  heightPx: 1024,
};

describe("canZoomIn", () => {
  it("上限より小さいズームなら true、上限なら false を返す", () => {
    expect(canZoomIn({ ...STATE, zoom: 9.5 })).toBe(true);
    expect(canZoomIn({ ...STATE, zoom: 10 })).toBe(false);
  });
});

describe("canZoomOut", () => {
  it("世界の高さが地図の高さと等しくなるズームより大きければ true、等しければ false を返す", () => {
    expect(canZoomOut({ ...STATE, zoom: 1.5 })).toBe(true);
    expect(canZoomOut({ ...STATE, zoom: 1 })).toBe(false);
  });

  it("設定した下限の方が大きければ、設定した下限で false を返す", () => {
    expect(canZoomOut({ ...STATE, zoom: 2, minZoom: 2 })).toBe(false);
  });
});
