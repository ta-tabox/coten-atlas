import { describe, expect, it } from "vitest";
import {
  getOffsetInList,
  getReorderMoves,
} from "@/components/motion/reorder/use-reorder-motion";

describe("getReorderMoves", () => {
  it("位置が変わった要素を、前の位置からの差で返し、変わらない要素を含めない", () => {
    const previous = new Map([
      ["sparta", { x: 0, y: 0 }],
      ["athens", { x: 0, y: 40 }],
      ["rome", { x: 0, y: 80 }],
    ]);
    const current = new Map([
      ["athens", { x: 0, y: 0 }],
      ["sparta", { x: 0, y: 40 }],
      ["rome", { x: 0, y: 80 }],
    ]);

    expect(getReorderMoves(previous, current)).toEqual([
      { key: "athens", kind: "move", dx: 0, dy: 40 },
      { key: "sparta", kind: "move", dx: 0, dy: -40 },
    ]);
  });

  it("前の描画に無かった要素を、現れる動きとして返す", () => {
    const previous = new Map([["sparta", { x: 0, y: 0 }]]);
    const current = new Map([
      ["sparta", { x: 0, y: 0 }],
      ["athens", { x: 60, y: 0 }],
    ]);

    expect(getReorderMoves(previous, current)).toEqual([
      { key: "athens", kind: "appear" },
    ]);
  });

  it("滑らせる要素を絞ると、ほかの位置が変わった要素を現れる動きとして返す", () => {
    const previous = new Map([
      ["sparta", { x: 0, y: 0 }],
      ["athens", { x: 0, y: 40 }],
    ]);
    const current = new Map([
      ["athens", { x: 0, y: 0 }],
      ["sparta", { x: 0, y: 40 }],
    ]);

    expect(getReorderMoves(previous, current, "athens")).toEqual([
      { key: "athens", kind: "move", dx: 0, dy: 40 },
      { key: "sparta", kind: "appear" },
    ]);
  });
});

describe("getOffsetInList", () => {
  it("並びが要素の位置の基準でなければ、並びより上の要素の高さが変わって並びごと下がっても、同じ位置を返す", () => {
    const sheet = {};
    const before = getOffsetInList(
      { offsetLeft: 16, offsetTop: 120, offsetParent: sheet },
      { offsetLeft: 8, offsetTop: 100 },
    );
    const after = getOffsetInList(
      { offsetLeft: 16, offsetTop: 220, offsetParent: sheet },
      { offsetLeft: 8, offsetTop: 200 },
    );

    expect(before).toEqual({ x: 8, y: 20 });
    expect(after).toEqual(before);
  });

  it("並びが要素の位置の基準なら、要素の位置をそのまま返す", () => {
    const list = { offsetLeft: 8, offsetTop: 100 };

    expect(
      getOffsetInList(
        { offsetLeft: 16, offsetTop: 20, offsetParent: list },
        list,
      ),
    ).toEqual({ x: 16, y: 20 });
  });
});
