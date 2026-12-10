/**
 * 閉じる動きの時間 `CLOSING_MS` が、`globals.css` の `@theme` の `--duration-close` と同じ値を持つかを見る。
 *
 * 閉じる動きは CSS が描き、閉じた後の状態の変更は TypeScript のタイマーが待つので、同じ値を 2 箇所に持ち、食い違いをこのテストで止める。
 * jsdom では `import.meta.url` が file URL にならないので、環境を node に指定してある。
 *
 * @vitest-environment node
 */

import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { CLOSING_MS } from "@/components/panel-motion/use-closing-motion";

const GLOBALS_CSS = fileURLToPath(
  new URL("../src/app/globals.css", import.meta.url),
);

describe("CLOSING_MS", () => {
  it("globals.css の --duration-close と同じ値を持つ", () => {
    const css = fs.readFileSync(GLOBALS_CSS, "utf8");
    const token = /--duration-close:\s*([^;]+);/.exec(css);

    expect(token?.[1].trim()).toBe(`${CLOSING_MS}ms`);
  });
});
