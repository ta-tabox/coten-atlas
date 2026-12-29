/**
 * デスクトップの幅で、シリーズが増えて一覧パネルが伸びる途中に、一覧のスクロールバーが出ないかを見る。
 * 中身の左右の端の位置は `panel-edges.spec.ts` が見る。
 */

import { expect, test } from "@playwright/test";
import { getOnMapSeriesCards } from "@scripts/e2e";
import { exportRoot, getViewport, openExport } from "@scripts/smoke";

test("時代を移して一覧パネルが伸びる間、一覧はスクロールできる状態にならず、スクロールバーを出さない", async ({
  page,
}) => {
  test.skip(getViewport(page).width < 768, "一覧パネルはデスクトップの幅だけ");

  const server = await openExport(page, exportRoot(), { pagePath: "/" });

  try {
    const cards = getOnMapSeriesCards(page);
    const slider = page.getByRole("slider");

    // 先史はシリーズが少なく、一覧パネルが低いので、次に時代を移すと伸びる。
    await slider.fill("0");
    await expect
      .poll(() =>
        page
          .locator("[data-series-panel] aside")
          .evaluate((panel) => panel.getAnimations().length),
      )
      .toBe(0);

    const shortCount = await cards.count();

    const growth = await page.evaluate(async () => {
      const panel = document.querySelector("[data-series-panel] aside");
      const frame = panel?.querySelector("[data-scroll-frame]");
      const input = document.querySelector<HTMLInputElement>(
        'input[type="range"]',
      );

      if (!panel || !frame || !input) {
        throw new Error("一覧パネルか era スライダーが無い");
      }

      // React は値を直に書き換えた input の変化を受けないので、もとの setter を通して書く。
      Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value",
      )?.set?.call(input, String(Math.round(Number(input.max) / 2)));
      input.dispatchEvent(new Event("input", { bubbles: true }));

      let overflowingFrames = 0;
      let scrollableFrames = 0;
      const deadline = performance.now() + 1_000;

      while (performance.now() < deadline) {
        await new Promise(requestAnimationFrame);

        if (
          panel.getAnimations().length > 0 &&
          frame.scrollHeight > frame.clientHeight
        ) {
          overflowingFrames += 1;

          if (getComputedStyle(frame).overflowY !== "hidden") {
            scrollableFrames += 1;
          }
        }
      }

      return { overflowingFrames, scrollableFrames };
    });

    expect(await cards.count()).toBeGreaterThan(shortCount);
    expect(growth.overflowingFrames).toBeGreaterThan(0);
    expect(growth.scrollableFrames).toBe(0);
  } finally {
    server.close();
  }
});
