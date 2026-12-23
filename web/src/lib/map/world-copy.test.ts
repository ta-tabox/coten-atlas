import { describe, expect, it } from "vitest";
import { toNearestWorldCopy } from "@/lib/map/world-copy";

describe("toNearestWorldCopy", () => {
  it.each([
    { reference: 0, expected: 139 },
    { reference: -100, expected: -221 },
    { reference: 400, expected: 499 },
  ])(
    "基準の経度が $reference なら、経度 139 を $expected にする",
    ({ reference, expected }) => {
      expect(toNearestWorldCopy([139, 35], reference)).toEqual([expected, 35]);
    },
  );
});
