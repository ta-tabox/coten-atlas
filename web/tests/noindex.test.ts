/**
 * 検証環境にだけ `noindex` を入れる `scripts/add-noindex.sh` と、本番に無いことを検証する `scripts/check-indexable.sh` のテストを置く。
 *
 * 2 本のスクリプトは配信のワークフローでしか走らないので、誤りを配信の前にこのテストで検出する。
 */

import { spawnSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const scriptsDir = path.join(import.meta.dirname, "../../scripts");

const NOINDEX_META = '<meta name="robots" content="noindex"/>';
const INDEXABLE_HTML =
  '<!DOCTYPE html><html><head><meta charSet="utf-8"/></head><body></body></html>';
const NOINDEX_HTML = `<!DOCTYPE html><html><head>${NOINDEX_META}</head><body></body></html>`;

let siteDir: string;

beforeEach(() => {
  siteDir = mkdtempSync(path.join(tmpdir(), "noindex-"));
});

afterEach(() => {
  rmSync(siteDir, { recursive: true });
});

/** 静的出力のディレクトリに、パス（`page`）の HTML（`html`）を書く。 */
function writePage(page: string, html: string): void {
  const pagePath = path.join(siteDir, page);

  mkdirSync(path.dirname(pagePath), { recursive: true });
  writeFileSync(pagePath, html);
}

/** 静的出力のディレクトリから、パス（`page`）の HTML を読む。 */
function readPage(page: string): string {
  return readFileSync(path.join(siteDir, page), "utf8");
}

/** スクリプト（`name`）を、ディレクトリ（`dir`）を引数にして走らせ、終了コードを返す。 */
function runScript(name: string, dir = siteDir): number | null {
  return spawnSync("/bin/bash", [path.join(scriptsDir, name), dir]).status;
}

describe("add-noindex.sh", () => {
  it("下の階層のページにも、head の先頭に noindex を入れる", () => {
    writePage("index.html", INDEXABLE_HTML);
    writePage("about/index.html", INDEXABLE_HTML);

    expect(runScript("add-noindex.sh")).toBe(0);
    expect(readPage("index.html")).toContain(`<head>${NOINDEX_META}`);
    expect(readPage("about/index.html")).toContain(`<head>${NOINDEX_META}`);
  });

  it("noindex を持つページは書き換えない", () => {
    writePage("404.html", NOINDEX_HTML);

    expect(runScript("add-noindex.sh")).toBe(0);
    expect(readPage("404.html")).toBe(NOINDEX_HTML);
  });

  it("head の無いページがあれば失敗する", () => {
    writePage("index.html", "<!DOCTYPE html><html><body></body></html>");

    expect(runScript("add-noindex.sh")).toBe(1);
  });

  it("HTML が 1 件も無ければ失敗する", () => {
    expect(runScript("add-noindex.sh")).toBe(1);
  });
});

describe("check-indexable.sh", () => {
  it("404 のページのほかに noindex が無ければ成功する", () => {
    writePage("index.html", INDEXABLE_HTML);
    writePage("404.html", NOINDEX_HTML);
    writePage("404/index.html", NOINDEX_HTML);
    writePage("_not-found/index.html", NOINDEX_HTML);

    expect(runScript("check-indexable.sh")).toBe(0);
    expect(runScript("check-indexable.sh", `${siteDir}/`)).toBe(0);
  });

  it("下の階層のページに noindex があれば失敗する", () => {
    writePage("index.html", INDEXABLE_HTML);
    writePage("about/index.html", NOINDEX_HTML);

    expect(runScript("check-indexable.sh")).toBe(1);
  });

  it("add-noindex.sh を通した成果物は失敗する", () => {
    writePage("index.html", INDEXABLE_HTML);
    runScript("add-noindex.sh");

    expect(runScript("check-indexable.sh")).toBe(1);
  });

  it("検証するページが 1 件も無ければ失敗する", () => {
    writePage("404.html", NOINDEX_HTML);

    expect(runScript("check-indexable.sh")).toBe(1);
  });
});
