/**
 * ワークフローが使う Actions が、コミットの SHA で固定されていることのテストを置く。
 *
 * タグは作者が別のコミットへ付け替えられるので、タグのままの Actions は、作者のリポジトリが乗っ取られると差し替わった中身を動かす。
 */

import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const workflowsDir = path.join(import.meta.dirname, "../../.github/workflows");

/** `workflow` の `uses:` のうち、40 桁の SHA と版の注釈（`# v6`）を持たないものを返す。 */
function listUnpinnedActions(workflow: string): string[] {
  const uses = [...workflow.matchAll(/^\s*(?:- )?uses:\s*(.+)$/gm)].map(
    (match) => match[1],
  );

  return uses.filter((use) => !/^[^@\s]+@[0-9a-f]{40} # v\d\S*$/.test(use));
}

describe("ワークフローの Actions", () => {
  it.each(readdirSync(workflowsDir))(
    "%s の Actions が SHA で固定されている",
    (name) => {
      const workflow = readFileSync(path.join(workflowsDir, name), "utf8");

      expect(
        listUnpinnedActions(workflow),
        `.github/workflows/${name} の uses を「<所有者>/<名前>@<40 桁の SHA> # v<版>」の形に直す`,
      ).toEqual([]);
    },
  );

  it("タグの指定と、版の注釈が無い指定を返す", () => {
    const sha = "0123456789abcdef0123456789abcdef01234567";
    const workflow = [
      "      - uses: actions/checkout@v6",
      `        uses: actions/cache@${sha}`,
      `      - uses: actions/setup-node@${sha} # v6.0.1`,
    ].join("\n");

    expect(listUnpinnedActions(workflow)).toEqual([
      "actions/checkout@v6",
      `actions/cache@${sha}`,
    ]);
  });
});
