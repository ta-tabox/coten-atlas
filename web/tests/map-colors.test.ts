/**
 * 地図の円と輪の色の表 `MAP_COLORS` が、`globals.css` の `@theme` の同じ名前のトークンと同じ値を持つかを見る。
 *
 * MapLibre の paint は CSS 変数を読めないので、同じ値を TypeScript と CSS の 2 箇所に持ち、食い違いをこのテストで止める。
 * `readGlobalsCss` が node の環境を要するので、環境を node に指定してある。
 *
 * @vitest-environment node
 */

import { describe, expect, it } from "vitest";
import { readGlobalsCss } from "@scripts/globals-css";
import { MAP_COLORS } from "@/lib/map/layers/shared";

describe("MAP_COLORS", () => {
  const css = readGlobalsCss();

  it.each(Object.entries(MAP_COLORS))(
    "%s は globals.css の同じ名前のトークンと同じ値を持つ",
    (name, value) => {
      const token = new RegExp(`--color-${name}:\\s*([^;]+);`).exec(css);

      expect(token?.[1].trim()).toBe(value);
    },
  );
});
