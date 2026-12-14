/**
 * 動きの時間とイージングの表 `MOTION_TOKENS` が、`globals.css` の `@theme` の同じ名前のトークンと同じ値を持つかを見る。
 *
 * MapLibre の paint と Web Animations API は CSS 変数を読めないので、同じ値を TypeScript と CSS の 2 箇所に持ち、食い違いをこのテストで止める。
 * jsdom では `import.meta.url` が file URL にならないので、環境を node に指定してある。
 *
 * @vitest-environment node
 */

import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { MOTION_TOKENS } from "@/lib/motion/tokens";

const GLOBALS_CSS = fileURLToPath(
  new URL("../src/app/globals.css", import.meta.url),
);

/** `MOTION_TOKENS` の値を、`globals.css` のトークンに書く形の文字列にして返す。 */
function cssValueOf(value: number | readonly number[]): string {
  if (typeof value === "number") {
    return `${value}ms`;
  }

  return `cubic-bezier(${value.join(", ")})`;
}

describe("MOTION_TOKENS", () => {
  const css = fs.readFileSync(GLOBALS_CSS, "utf8");

  it.each(Object.entries(MOTION_TOKENS))(
    "%s は globals.css の同じ名前のトークンと同じ値を持つ",
    (name, value) => {
      const token = new RegExp(`--${name}:\\s*([^;]+);`).exec(css);

      expect(token?.[1].trim()).toBe(cssValueOf(value));
    },
  );
});
