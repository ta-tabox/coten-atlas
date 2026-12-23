/**
 * `web/src/app/globals.css` の中身を読む関数を置く。
 * 読んだ CSS の判定は持たず、`globals.css` の値や規則を見る単体テストが持つ。
 */

import fs from "node:fs";
import { fileURLToPath } from "node:url";

/**
 * `globals.css` の中身を文字列で返し、読めなければ throw する。
 *
 * jsdom では `import.meta.url` が file URL にならないので、呼ぶテストは環境を node に指定する。
 */
export function readGlobalsCss(): string {
  const file = fileURLToPath(
    new URL("../src/app/globals.css", import.meta.url),
  );

  return fs.readFileSync(file, "utf8");
}
