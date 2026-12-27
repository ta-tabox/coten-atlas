/**
 * `web/src/app/globals.css` と、そこから読み込む部品の隣の CSS の中身を読む関数を置く。
 * 読んだ CSS の判定は持たず、値や規則を見る単体テストが持つ。
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/**
 * `globals.css` の中身を、相対パスの `@import` をその CSS の中身に置き換えた文字列で返す。
 * どれかのファイルを読めなければ throw する。
 *
 * jsdom では `import.meta.url` が file URL にならないので、呼ぶテストは環境を node に指定する。
 */
export function readGlobalsCss(): string {
  const file = fileURLToPath(
    new URL("../src/app/globals.css", import.meta.url),
  );
  const css = fs.readFileSync(file, "utf8");

  return css.replaceAll(/@import "(\.[^"]+)";/g, (_, relative: string) =>
    fs.readFileSync(path.resolve(path.dirname(file), relative), "utf8"),
  );
}
