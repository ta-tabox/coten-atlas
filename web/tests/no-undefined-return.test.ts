/**
 * 自前の関数の戻り値の型に `undefined` を書いたら止める Biome のプラグイン（`biome-plugins/no-undefined-return.grit`）のテストを置く。
 *
 * 本物の `biome.json` とプラグインを一時ディレクトリへ写し、`web/` と同じ相対パスに試料を置いて走らせる。
 * 試料を `web/src` に直に書くと、並行して走る lint と `git ls-files` を見るテストが試料を拾う。
 */

import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";

const repositoryRoot = spawnSync("git", ["rev-parse", "--show-toplevel"], {
  cwd: import.meta.dirname,
  encoding: "utf8",
}).stdout.trim();

const biomeBin = path.join(repositoryRoot, "web/node_modules/.bin/biome");

/**
 * プラグインが止める試料。
 *
 * キーはリポジトリのルートからの相対パス。
 */
const REJECTED_SAMPLES = {
  "web/src/lib/function.ts":
    "export function findName(): string | undefined {\n  return undefined;\n}\n",
  "web/src/lib/arrow.ts":
    "export const findName = (): string | undefined => undefined;\n",
  "web/src/lib/method.ts":
    "export class Names {\n  find(): string | undefined {\n    return undefined;\n  }\n}\n",
  "web/src/lib/promise.ts":
    'export async function findName(): Promise<string | undefined> {\n  return "a";\n}\n',
  "web/scripts/script.ts":
    "export function findName(): string | undefined {\n  return undefined;\n}\n",
};

/**
 * プラグインが通す試料。
 *
 * キーはリポジトリのルートからの相対パス。
 */
const ACCEPTED_SAMPLES = {
  "web/src/lib/null.ts":
    "export function findName(): string | null {\n  return null;\n}\n",
  "web/src/lib/find.ts":
    'export function findFirst(names: string[]): string | null {\n  const name = names.find((value) => value !== "");\n\n  return name ?? null;\n}\n',
  "web/src/lib/map-get.ts":
    "export function getName(names: Map<string, string>, key: string): string | null {\n  return names.get(key) ?? null;\n}\n",
  "web/src/lib/optional.ts":
    'import { z } from "zod";\n\nexport const itemSchema = z.object({ title: z.string().optional() });\n',
  "web/src/lib/env.ts":
    "export function readName(env: Record<string, string | undefined>): string | null {\n  const name: string | undefined = env.NAME;\n\n  return name ?? null;\n}\n",
  "web/src/components/Link.tsx":
    'export function Link({ isCurrent }: { isCurrent: boolean }) {\n  return <a aria-current={isCurrent ? "page" : undefined}>a</a>;\n}\n',
  "web/src/lib/function-type.ts":
    "export type FindName = () => string | undefined;\n",
  "web/src/lib/suppressed.ts":
    "// biome-ignore lint/plugin/no-undefined-return: 試料の理由。\nexport function findName(): string | undefined {\n  return undefined;\n}\n",
  "web/src/lib/helper.test.ts":
    "export function findName(): string | undefined {\n  return undefined;\n}\n",
  "web/tests/helper.ts":
    "export function findName(): string | undefined {\n  return undefined;\n}\n",
  "web/scripts/lint-comments.ts":
    "export function findName(): string | undefined {\n  return undefined;\n}\n",
};

const sandbox = mkdtempSync(path.join(tmpdir(), "no-undefined-return-"));

afterAll(() => {
  rmSync(sandbox, { recursive: true, force: true });
});

/**
 * 一時ディレクトリ（`sandbox`）へ設定と試料（`samples`）を書き、Biome のプラグインが報告したファイルのパスを返す。
 *
 * Biome の出力が JSON として読めなければ throw する。
 */
function listReportedPaths(samples: Record<string, string>): string[] {
  cpSync(
    path.join(repositoryRoot, "biome.json"),
    path.join(sandbox, "biome.json"),
  );
  cpSync(
    path.join(repositoryRoot, "biome-plugins"),
    path.join(sandbox, "biome-plugins"),
    { recursive: true },
  );

  for (const [relativePath, content] of Object.entries(samples)) {
    const samplePath = path.join(sandbox, relativePath);

    mkdirSync(path.dirname(samplePath), { recursive: true });
    writeFileSync(samplePath, content);
  }

  // 一時ディレクトリは git の作業ツリーでないので、`.gitignore` を読む設定を切る。
  const result = spawnSync(
    biomeBin,
    ["lint", "--vcs-enabled=false", "--reporter=json", "."],
    { cwd: sandbox, encoding: "utf8" },
  );
  const report: {
    diagnostics: { category: string; location: { path: string } }[];
  } = JSON.parse(result.stdout);

  return report.diagnostics
    .filter((diagnostic) => diagnostic.category === "plugin")
    .map((diagnostic) => diagnostic.location.path);
}

const reportedPaths = listReportedPaths({
  ...REJECTED_SAMPLES,
  ...ACCEPTED_SAMPLES,
});

describe("no-undefined-return のプラグイン", () => {
  it.each(Object.keys(REJECTED_SAMPLES))(
    "%s の関数が戻り値の型に undefined を書くと、報告が出る",
    (relativePath) => {
      expect(reportedPaths).toContain(relativePath);
    },
  );

  it.each(Object.keys(ACCEPTED_SAMPLES))(
    "%s は例外か対象の外なので、報告が出ない",
    (relativePath) => {
      expect(reportedPaths).not.toContain(relativePath);
    },
  );
});
