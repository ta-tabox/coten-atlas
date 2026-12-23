/**
 * ワークフローが使う Playwright のイメージの版が、`@playwright/test` の版と一致することのテストを置く。
 *
 * ブラウザは版ごとのイメージに入っているので、`@playwright/test` だけを上げると、CI がブラウザを開けなくなる。
 */

import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import playwrightPackage from "@playwright/test/package.json";
import { describe, expect, it } from "vitest";

const workflowsDir = path.join(import.meta.dirname, "../../.github/workflows");

/** `workflow` が指定する Playwright のイメージのうち、版が `version` でないものを返す。 */
function listMismatchedImages(workflow: string, version: string): string[] {
  const images = workflow.match(/mcr\.microsoft\.com\/playwright:\S+/g) ?? [];

  return images.filter(
    (image) => image !== `mcr.microsoft.com/playwright:v${version}-noble`,
  );
}

describe("ワークフローの Playwright のイメージ", () => {
  const { version } = playwrightPackage;

  it.each(["check.yml", "claude.yml"])(
    "%s は Playwright のイメージを使う",
    (name) => {
      expect(readFileSync(path.join(workflowsDir, name), "utf8")).toContain(
        "image: mcr.microsoft.com/playwright:",
      );
    },
  );

  it.each(readdirSync(workflowsDir))(
    "%s のイメージの版が、入っている @playwright/test の版と一致する",
    (name) => {
      const workflow = readFileSync(path.join(workflowsDir, name), "utf8");

      expect(
        listMismatchedImages(workflow, version),
        `.github/workflows/${name} のイメージを mcr.microsoft.com/playwright:v${version}-noble に直す（手順は docs/HARNESS.md「Playwright の版を上げる」）`,
      ).toEqual([]);
    },
  );

  it("版の違うイメージを返す", () => {
    expect(
      listMismatchedImages(
        "image: mcr.microsoft.com/playwright:v1.0.0-noble\n",
        "1.0.1",
      ),
    ).toEqual(["mcr.microsoft.com/playwright:v1.0.0-noble"]);
  });
});
