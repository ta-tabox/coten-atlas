import { describe, expect, it } from "vitest";
import { reorderMovesOf } from "@/components/panel-motion/use-reorder-motion";

describe("reorderMovesOf", () => {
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

    expect(reorderMovesOf(previous, current)).toEqual([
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

    expect(reorderMovesOf(previous, current)).toEqual([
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

    expect(reorderMovesOf(previous, current, "athens")).toEqual([
      { key: "athens", kind: "move", dx: 0, dy: 40 },
      { key: "sparta", kind: "appear" },
    ]);
  });
});
