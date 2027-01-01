/**
 * 相手は `next build` が吐いた `out/` の実物なので、`pnpm build` の後でしか回せない。
 * 見るのは次のことだけで、地図の絵が正しいかは見ない。
 *
 * - 同一オリジンへの 4xx / 5xx と実行時エラーが無いこと
 * - 地図の canvas の寸法が画面と合うこと
 * - 管理画面が混ざっていないこと
 * - アイコンの指定が指す画像が在ること
 */

import { existsSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import {
  exportRoot,
  getViewport,
  getViolations,
  listAdminPaths,
  observe,
  resolveWithinRoot,
} from "@scripts/smoke";

const EXPORT_ROOT = exportRoot();

test("配信物が自足している", async ({ page }) => {
  expect(
    existsSync(path.join(EXPORT_ROOT, "index.html")),
    `${EXPORT_ROOT} に静的成果物が無い。先に pnpm build を回す。`,
  ).toBe(true);

  const observation = await observe(page, EXPORT_ROOT);

  expect(getViolations(observation, getViewport(page))).toEqual([]);
});

test("配信物に管理画面が混ざっていない", () => {
  expect(
    existsSync(path.join(EXPORT_ROOT, "index.html")),
    `${EXPORT_ROOT} に静的成果物が無い。先に pnpm build を回す。`,
  ).toBe(true);

  expect(listAdminPaths(EXPORT_ROOT)).toEqual([]);
});

for (const iconKind of ["icon", "apple-touch-icon"]) {
  test(`${iconKind} の指定が、配信物に在る画像を指す`, async ({ page }) => {
    await observe(page, EXPORT_ROOT);

    const href = await page
      .locator(`link[rel="${iconKind}"]`)
      .evaluate((link: HTMLLinkElement) => link.href);
    const { pathname } = new URL(href);
    const file = resolveWithinRoot(EXPORT_ROOT, pathname);

    expect(
      file !== null && existsSync(file),
      `${pathname} の画像が ${EXPORT_ROOT} に無い。`,
    ).toBe(true);
  });
}
