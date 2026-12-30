/**
 * シートの段ごとの高さの計算の単体テストを置く。
 * 関心は、測った値と画面の大きさから決まる、段の高さと、中身をスクロールさせる要否である。
 */

import { describe, expect, it } from "vitest";
import {
  getSheetHeightPx,
  getSheetHeightStyle,
  halfHeightPx,
  isSheetScrollNeeded,
  type MeasuredSheetHeights,
} from "@/lib/sheet/sheet-height";

/** `half` の段が 400px、`expanded` の段が最も高くて 712px になる画面。 */
const VIEWPORT = { heightPx: 800, rootFontSizePx: 16 };

/** 中身の高さだけを `content` に替えた、測った値を返す。 */
function measuredWithContent(content: number | null): MeasuredSheetHeights {
  return { collapsed: 40, peek: 160, content };
}

describe("halfHeightPx", () => {
  it.each([
    { name: "高い画面なら、画面の高さの半分", heightPx: 800, expected: 400 },
    {
      name: "半分が 24rem より低い画面なら、24rem",
      heightPx: 664,
      expected: 384,
    },
    {
      name: "24rem が画面の高さの 6 割を超えるなら、6 割",
      heightPx: 500,
      expected: 300,
    },
  ])("$name を返す", ({ heightPx, expected }) => {
    expect(halfHeightPx({ heightPx, rootFontSizePx: 16 })).toBe(expected);
  });
});

describe("getSheetHeightPx", () => {
  it.each([
    { stage: "collapsed", expected: 40 },
    { stage: "peek", expected: 160 },
    { stage: "half", expected: 400 },
    { stage: "expanded", expected: 712 },
  ] as const)(
    "中身を測らないシートの $stage の段は $expected px を返す",
    ({ stage, expected }) => {
      expect(getSheetHeightPx(stage, measuredWithContent(null), VIEWPORT)).toBe(
        expected,
      );
    },
  );

  it("ルートの文字の大きさが変わると、expanded の段で上端に残す高さも比例して変わる", () => {
    expect(
      getSheetHeightPx("expanded", measuredWithContent(null), {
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
      name: "half の段より低い中身なら、half の段",
      content: 300,
      expected: 400,
    },
  ])("expanded の段は、$nameの高さを返す", ({ content, expected }) => {
    expect(
      getSheetHeightPx("expanded", measuredWithContent(content), VIEWPORT),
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
    { stage: "collapsed", content: 500, expected: "40px" },
    { stage: "peek", content: 500, expected: "160px" },
    { stage: "half", content: 500, expected: "clamp(50dvh, 24rem, 60dvh)" },
    { stage: "expanded", content: null, expected: "calc(100dvh - 5.5rem)" },
    {
      stage: "expanded",
      content: 500,
      expected:
        "clamp(clamp(50dvh, 24rem, 60dvh), 500px, calc(100dvh - 5.5rem))",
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
