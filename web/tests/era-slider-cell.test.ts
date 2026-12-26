/**
 * era スライダーで窓の中心がある時代区分のセルの強調が、`EraSlider.css` の `era-slider-cell` で文字の太さと色だけになっているかを見る。
 *
 * 強調したセルだけに地や下線が付くと窓の帯が目立たなくなるので、強調の規則に別の宣言が増えたらこのテストで止める。
 * `readGlobalsCss` が node の環境を要するので、環境を node に指定してある。
 *
 * @vitest-environment node
 */

import { describe, expect, it } from "vitest";
import { readGlobalsCss } from "@scripts/globals-css";

describe("era-slider-cell", () => {
  const css = readGlobalsCss();

  it("窓の中心がある時代区分のセルは、文字の太さと色だけで強調される", () => {
    const rule =
      /@utility era-slider-cell \{[\s\S]*?&\[data-emphasized="true"\] \{([^}]*)\}/.exec(
        css,
      );

    expect(rule?.[1].trim()).toBe("@apply font-bold text-ink;");
  });
});
