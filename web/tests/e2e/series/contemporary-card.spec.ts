/**
 * 同じ時代のシリーズのカードが、地名の長さとタグの数によらず、横にはみ出さず同じ高さになるかを見る。
 * 地名を出すかとタグを出すかは `ContemporarySeriesItem.test.tsx` が見る。
 */

import { expect, test } from "@playwright/test";
import { exportRoot, getViewport, openExport } from "@scripts/smoke";

/** 選ぶと、地名が最も長いシリーズとタグが 4 個のシリーズの両方が年表に並ぶシリーズの id。 */
const SERIES_ID = "ukraine-to-russia";

test("スマホの幅で、最も長い地名とタグ 4 個のカードは、横にはみ出さずほかのカードと同じ高さになる", async ({
  page,
}) => {
  test.skip(getViewport(page).width >= 768, "スマホの幅だけ");

  const server = await openExport(page, exportRoot(), {
    pagePath: `/?series=${SERIES_ID}`,
  });

  try {
    await page
      .getByTestId("detail-sheet")
      .getByRole("button", { name: /^同じ時代/ })
      .click();

    const cards = page
      .getByRole("list", { name: "同じ時代のシリーズ" })
      .getByRole("button");

    await expect(
      cards.filter({ hasText: "コレージュ・ド・フランス" }),
    ).toHaveCount(1);

    const layouts = await cards.evaluateAll((buttons) =>
      buttons.map((button) => {
        const right = button.getBoundingClientRect().right;
        const place = button.querySelector("[data-series-place]");
        const tags = button.querySelector("[data-series-tags]");

        return {
          height: button.getBoundingClientRect().height,
          isPlaceInside:
            place === null || place.getBoundingClientRect().right <= right,
          tagCount: tags?.children.length ?? 0,
          isEveryTagShown:
            tags !== null && tags.scrollWidth <= tags.clientWidth,
        };
      }),
    );

    expect(layouts.some((layout) => layout.tagCount === 4)).toBe(true);
    expect(new Set(layouts.map((layout) => layout.height)).size).toBe(1);
    expect(layouts.filter((layout) => !layout.isPlaceInside)).toEqual([]);
    expect(layouts.filter((layout) => !layout.isEveryTagShown)).toEqual([]);
  } finally {
    server.close();
  }
});
