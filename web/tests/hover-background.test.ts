/**
 * 公開画面の部品が、ホバーの薄い背景色（`hover:bg-rule/*`）を、動きで置き換えられない要素にだけ残しているかを見る。
 *
 * 背景色を残す要素とその理由は、下の `ALLOWED_HOVER_BACKGROUNDS` が持つ。
 * jsdom では `import.meta.url` が file URL にならないので、環境を node に指定してある。
 *
 * @vitest-environment node
 */

import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/**
 * ホバーの背景色を残してよい数を、`src/components/` からのファイルのパスをキーにして持つ表。
 * 表に無いファイルは 0 個とみなす。
 */
const ALLOWED_HOVER_BACKGROUNDS: Record<string, number> = {
  // 閉じた一覧を開くボタンは、向きを持つ記号を持たず、動かす部分が無い。
  "series-panel/SeriesPanel.tsx": 1,
  // 区画の見出しの三角は開閉の状態を示すので、ホバーで動かすと開閉と取り違える。
  "series-panel/SeriesPanelSection.tsx": 1,
  // era スライダーのアイコンは拡大・縮小・固定で形が違い、共通の動きの向きが無い。
  "era-slider/EraSliderIconButton.tsx": 1,
};

const COMPONENTS_DIR = fileURLToPath(
  new URL("../src/components/", import.meta.url),
);

/**
 * 公開画面の部品のファイルを、`src/components/` からのパスで返す。
 * 管理画面の部品（`admin/`）は公開画面に出ないので含めない。
 */
const PUBLIC_COMPONENT_FILES = fs
  .readdirSync(COMPONENTS_DIR, { recursive: true, encoding: "utf8" })
  .filter((file) => file.endsWith(".tsx") && !file.endsWith(".test.tsx"))
  .filter((file) => !file.startsWith("admin/"));

/** `file` の中の、ホバーの背景色を罫線の色で付けるクラスの数を返す。 */
function hoverBackgroundCountOf(file: string): number {
  const source = fs.readFileSync(`${COMPONENTS_DIR}${file}`, "utf8");

  return source.match(/hover:bg-rule\//g)?.length ?? 0;
}

describe("ホバーの背景色", () => {
  it("公開画面の部品のファイルを見つける", () => {
    expect(PUBLIC_COMPONENT_FILES).toContain(
      "series-panel/SeriesPanelItem.tsx",
    );
  });

  it.each(PUBLIC_COMPONENT_FILES)(
    "%s は、残すと決めた数より多くホバーの背景色を持たない",
    (file) => {
      expect(hoverBackgroundCountOf(file)).toBe(
        ALLOWED_HOVER_BACKGROUNDS[file] ?? 0,
      );
    },
  );
});
