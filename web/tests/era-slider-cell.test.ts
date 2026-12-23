/**
 * era スライダーで窓の中心がある時代区分のセルの強調が、`globals.css` の `era-slider-cell` で文字の太さと色だけになっているかを見る。
 *
 * 強調したセルだけに地や下線が付くと窓の帯が目立たなくなるので、強調の規則に別の宣言が増えたらこのテストで止める。
 * jsdom では `import.meta.url` が file URL にならないので、環境を node に指定してある。
 *
 * @vitest-environment node
 */

import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const GLOBALS_CSS = fileURLToPath(
  new URL("../src/app/globals.css", import.meta.url),
);

describe("era-slider-cell", () => {
  const css = fs.readFileSync(GLOBALS_CSS, "utf8");

  it("窓の中心がある時代区分のセルは、文字の太さと色だけで強調される", () => {
    const rule =
      /@utility era-slider-cell \{[\s\S]*?&\[data-emphasized="true"\] \{([^}]*)\}/.exec(
        css,
      );

    expect(rule?.[1].trim()).toBe("@apply font-bold text-ink;");
  });
});
