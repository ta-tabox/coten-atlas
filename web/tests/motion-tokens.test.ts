/**
 * 動きの時間とイージングの表 `MOTION_TOKENS` が、`globals.css` の `@theme` の同じ名前のトークンと同じ値を持つかを見る。
 *
 * MapLibre の paint と Web Animations API は CSS 変数を読めないので、同じ値を TypeScript と CSS の 2 箇所に持ち、食い違いをこのテストで止める。
 * `readGlobalsCss` が node の環境を要するので、環境を node に指定してある。
 *
 * @vitest-environment node
 */

import { describe, expect, it } from "vitest";
import { readGlobalsCss } from "@scripts/globals-css";
import { MOTION_TOKENS } from "@/lib/motion/tokens";

/** `MOTION_TOKENS` の値を、`globals.css` のトークンに書く形の文字列にして返す。 */
function toCssValue(value: number | readonly number[]): string {
  if (typeof value === "number") {
    return `${value}ms`;
  }

  return `cubic-bezier(${value.join(", ")})`;
}

describe("MOTION_TOKENS", () => {
  const css = readGlobalsCss();

  it.each(Object.entries(MOTION_TOKENS))(
    "%s は globals.css の同じ名前のトークンと同じ値を持つ",
    (name, value) => {
      const token = new RegExp(`--${name}:\\s*([^;]+);`).exec(css);

      expect(token?.[1].trim()).toBe(toCssValue(value));
    },
  );
});
