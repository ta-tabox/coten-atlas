/**
 * CI の Check（`.github/workflows/check.yml`）が、`web/` の Playwright の設定と版に合うことのテストを置く。
 *
 * CI は project を名指しして分けるので、`playwright.config.ts` に端末を足して `check.yml` へ足し忘れると、足した端末の検査が走らないまま緑になる。
 * ブラウザは版ごとのイメージに入っているので、`@playwright/test` だけを上げると、CI がブラウザを開けなくなる。
 */

import { readFileSync } from "node:fs";
import path from "node:path";
import playwrightPackage from "@playwright/test/package.json";
import { describe, expect, it } from "vitest";
// biome-ignore lint/style/noRestrictedImports: 設定ファイルは `web/` の直下にあり、`@` の別名が指す範囲の外にある。
import playwrightConfig from "../playwright.config";

const workflowPath = path.join(
  import.meta.dirname,
  "../../.github/workflows/check.yml",
);

/**
 * `workflow` の matrix の `project` の行から、Playwright へ渡す project 名の指定（末尾の `*` は任意の文字列）を返す。
 *
 * 行が無ければ throw する。
 */
function listMatrixPatterns(workflow: string): string[] {
  const projectLineMatch = workflow.match(/^\s+project: \[(.+)\]$/m);

  if (projectLineMatch === null) {
    throw new Error(`${workflowPath} に matrix の project の行が無い`);
  }

  return [...projectLineMatch[1].matchAll(/"([^"]+)"/g)].map(
    (match) => match[1],
  );
}

/**
 * `names` のうち、当たる指定が `patterns` にちょうど一つでない project 名を返す。
 *
 * 当たる指定が無い project は CI で走らず、二つ以上ある project は CI で重ねて走る。
 */
function listMismatchedProjects(
  names: readonly string[],
  patterns: readonly string[],
): string[] {
  return names.filter(
    (name) =>
      patterns.filter((pattern) => path.matchesGlob(name, pattern)).length !==
      1,
  );
}

describe("check.yml の matrix の project", () => {
  it("playwright.config.ts のすべての project に、ちょうど一つの指定が当たる", () => {
    const patterns = listMatrixPatterns(readFileSync(workflowPath, "utf8"));
    const names = (playwrightConfig.projects ?? []).map(
      ({ name }) => name ?? "",
    );

    expect(names).not.toEqual([]);
    expect(listMismatchedProjects(names, patterns)).toEqual([]);
  });

  it("どの指定にも当たらない project を返す", () => {
    expect(
      listMismatchedProjects(["e2e-desktop", "e2e-tablet"], ["e2e-desktop"]),
    ).toEqual(["e2e-tablet"]);
  });

  it("二つの指定に当たる project を返す", () => {
    expect(
      listMismatchedProjects(["e2e-desktop"], ["e2e-*", "e2e-desktop"]),
    ).toEqual(["e2e-desktop"]);
  });
});

describe("check.yml のコンテナのイメージ", () => {
  it("タグの版が、入っている @playwright/test の版と一致する", () => {
    expect(readFileSync(workflowPath, "utf8")).toContain(
      `image: mcr.microsoft.com/playwright:v${playwrightPackage.version}-noble\n`,
    );
  });
});
