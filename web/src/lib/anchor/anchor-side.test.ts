import { describe, expect, it } from "vitest";
import { getAnchorSide } from "@/lib/anchor/anchor-side";

describe("getAnchorSide", () => {
  const base = {
    height: 150,
    gap: 22,
    clearance: { top: 56, bottom: 0 },
    viewportHeight: 800,
  };

  it("指す点の上に枠の高さが入るとき、上を選び、上の空きを返す", () => {
    expect(getAnchorSide({ ...base, pointY: 400 })).toEqual({
      side: "above",
      space: 400 - 22 - 56,
    });
  });

  it("上の空きがちょうど枠の高さなら、上を選ぶ", () => {
    expect(getAnchorSide({ ...base, pointY: 56 + 22 + 150 }).side).toBe(
      "above",
    );
  });

  it("上に入らず下に入るとき、下を選び、下の空きを返す", () => {
    expect(getAnchorSide({ ...base, pointY: 100 })).toEqual({
      side: "below",
      space: 800 - (100 + 22),
    });
  });

  it("上にも下にも入らないとき、広い方を選ぶ", () => {
    // 上は 200 - 22 - 56 = 122px、下は 300 - 100 - (200 + 22) = 0px。
    expect(
      getAnchorSide({
        ...base,
        pointY: 200,
        height: 192,
        clearance: { top: 56, bottom: 100 },
        viewportHeight: 300,
      }),
    ).toEqual({ side: "above", space: 122 });
  });

  it("上の空きが負になる位置では、空きを 0 として返す", () => {
    expect(
      getAnchorSide({
        ...base,
        pointY: 60,
        clearance: { top: 56, bottom: 800 },
      }),
    ).toEqual({ side: "above", space: 0 });
  });
});
