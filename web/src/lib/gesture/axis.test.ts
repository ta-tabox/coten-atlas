/** `getPointerAxis` が、押した点からの移動を縦・横・まだ決まらないに分けることを確かめる。 */

import { describe, expect, it } from "vitest";
import { getPointerAxis, POINTER_AXIS_SLOP_PX } from "@/lib/gesture/axis";

describe("getPointerAxis", () => {
  it("どちらの向きにも判定の距離以内しか動いていなければ、まだ決めない", () => {
    expect(
      getPointerAxis({ dx: POINTER_AXIS_SLOP_PX, dy: -POINTER_AXIS_SLOP_PX }),
    ).toBe("pending");
  });

  it("横に多く動いていれば横にする", () => {
    expect(getPointerAxis({ dx: -10, dy: 3 })).toBe("horizontal");
  });

  it("縦に多く動いていれば縦にする", () => {
    expect(getPointerAxis({ dx: 3, dy: -10 })).toBe("vertical");
  });

  it("縦と横に同じだけ動いていれば縦にする", () => {
    expect(getPointerAxis({ dx: 8, dy: 8 })).toBe("vertical");
  });
});
