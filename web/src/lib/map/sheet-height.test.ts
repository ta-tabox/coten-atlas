/**
 * シートの段ごとの高さの計算の単体テストを置く。
 * 関心は、測った値と画面の大きさから決まる、段の高さと、中身をスクロールさせる要否である。
 */

import { describe, expect, it } from "vitest";
import {
  getSheetHeightPx,
  getSheetHeightStyle,
  isSheetScrollNeeded,
  listHeightPx,
  type MeasuredSheetHeights,
} from "@/lib/map/sheet-height";

/** `list` の段が 400px、`full` の段が最も高くて 712px になる画面。 */
const VIEWPORT = { heightPx: 800, rootFontSizePx: 16 };

/** 中身の高さだけを `content` に替えた、測った値を返す。 */
function measuredWithContent(content: number | null): MeasuredSheetHeights {
  return { closed: 40, era: 160, content };
}

describe("listHeightPx", () => {
  it("画面の高さの半分を返す", () => {
    expect(listHeightPx(800)).toBe(400);
  });
});

describe("getSheetHeightPx", () => {
  it.each([
    { stage: "closed", expected: 40 },
    { stage: "era", expected: 160 },
    { stage: "list", expected: 400 },
    { stage: "full", expected: 712 },
  ] as const)(
    "中身を測らないシートの $stage の段は $expected px を返す",
    ({ stage, expected }) => {
      expect(getSheetHeightPx(stage, measuredWithContent(null), VIEWPORT)).toBe(
        expected,
      );
    },
  );

  it("ルートの文字の大きさが変わると、full の段で上端に残す高さも比例して変わる", () => {
    expect(
      getSheetHeightPx("full", measuredWithContent(null), {
        heightPx: 800,
        rootFontSizePx: 20,
      }),
    ).toBe(690);
  });

  it.each([
    { name: "上限と同じ高さの中身なら、上限", content: 712, expected: 712 },
    { name: "上限を超える中身なら、上限", content: 713, expected: 712 },
    { name: "上限より低い中身なら、中身", content: 500, expected: 500 },
    {
      name: "list の段より低い中身なら、list の段",
      content: 300,
      expected: 400,
    },
  ])("full の段は、$nameの高さを返す", ({ content, expected }) => {
    expect(
      getSheetHeightPx("full", measuredWithContent(content), VIEWPORT),
    ).toBe(expected);
  });
});

describe("isSheetScrollNeeded", () => {
  it.each([
    { name: "上限を超える中身", content: 713, expected: true },
    { name: "上限と同じ高さの中身", content: 712, expected: false },
    { name: "測っていない中身", content: null, expected: false },
  ])("$nameなら $expected を返す", ({ content, expected }) => {
    expect(isSheetScrollNeeded(measuredWithContent(content), VIEWPORT)).toBe(
      expected,
    );
  });
});

describe("getSheetHeightStyle", () => {
  it.each([
    { stage: "closed", content: 500, expected: "40px" },
    { stage: "era", content: 500, expected: "160px" },
    { stage: "list", content: 500, expected: "50dvh" },
    { stage: "full", content: null, expected: "calc(100dvh - 5.5rem)" },
    {
      stage: "full",
      content: 500,
      expected: "clamp(50dvh, 500px, calc(100dvh - 5.5rem))",
    },
  ] as const)(
    "$stage の段で中身の高さが $content なら $expected を返す",
    ({ stage, content, expected }) => {
      expect(getSheetHeightStyle(stage, measuredWithContent(content))).toBe(
        expected,
      );
    },
  );
});
