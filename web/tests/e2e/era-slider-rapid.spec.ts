/**
 * era スライダーのつまみを素早く往復させても、ページが落ちず、URL の書き換えが回数の上限を超えないことを見る。
 *
 * Safari は `history.replaceState` を 10 秒に 100 回より多く呼ぶと SecurityError を throw する。
 * effect の中で例外が起きると React は画面全体を unmount するので、ページが表示されなくなる。
 * 例外が出るのは WebKit だけで、ヘッドレスの Chromium は 200 回の移動に 20 秒以上かかりテストの制限に収まらないので、WebKit の project（`e2e-iphone`）だけで走らせる。
 *
 * 相手は `next build` が吐いた `out/` の実物なので、`pnpm build` の後でしか回せない。
 */

import { expect, test } from "@playwright/test";
import { exportRoot, openExport } from "@scripts/smoke";

/** つまみを往復させる pointermove の回数。 */
const MOVE_COUNT = 200;

/**
 * WebKit が `history.replaceState` の呼び出しを許す、10 秒あたりの回数。
 * つまみの移動は WebKit で 10 秒以内に終わるので、テストはドラッグ全体の呼び出し回数をこの値と比べる。
 * 入力の間隔が書き込みを待つ時間を超えると回数が増え、その頻度は実機の負荷で変わるので、回数が 1 かは見ない。
 */
const REPLACE_STATE_LIMIT_PER_10_SECONDS = 100;

test.skip(
  ({ browserName }) => browserName !== "webkit",
  "SecurityError を出すのは WebKit だけ",
);

test("つまみを素早く往復させた後も、地図の canvas が表示されたままで、例外が出ず、URL の書き換えは WebKit の上限を下回る", async ({
  page,
}) => {
  const errors: string[] = [];

  page.on("pageerror", (error) => errors.push(String(error)));
  page.on("console", (message) => {
    if (message.type() === "error") {
      errors.push(message.text());
    }
  });
  await page.addInitScript(() => {
    const counter = { replaceState: 0 };
    const original = window.history.replaceState.bind(window.history);

    Object.assign(window, { __eraRapid: counter });
    window.history.replaceState = (...args) => {
      counter.replaceState += 1;

      return original(...args);
    };
  });

  const server = await openExport(page, exportRoot(), { pagePath: "/" });

  try {
    const track = page.getByTestId("era-slider-track");
    const box = await track.boundingBox();

    if (box === null) {
      throw new Error("era スライダーのトラックが画面に無い");
    }

    const y = box.y + box.height / 2;
    const left = box.x + 10;
    const width = box.width - 20;

    await page.mouse.move(left, y);
    await page.mouse.down();

    for (let step = 0; step < MOVE_COUNT; step += 1) {
      const ratio = (step % 40) / 40;

      await page.mouse.move(left + (step % 2 ? ratio : 1 - ratio) * width, y);
    }

    await page.mouse.up();

    await expect(page.locator("canvas.maplibregl-canvas")).toBeVisible();

    const replaceStateCount = await page.evaluate(
      () =>
        (window as unknown as { __eraRapid: { replaceState: number } })
          .__eraRapid.replaceState,
    );

    expect(replaceStateCount).toBeLessThan(REPLACE_STATE_LIMIT_PER_10_SECONDS);
    expect(errors).toEqual([]);
  } finally {
    server.close();
  }
});
