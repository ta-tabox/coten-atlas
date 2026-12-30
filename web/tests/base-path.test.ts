/**
 * 見るのは `src/lib/base-path.ts` の `readBasePath` で、環境変数の値から公開先のパスの接頭辞を決める規則である。
 */

import { describe, expect, it } from "vitest";
import { readBasePath } from "@/lib/base-path";

describe("readBasePath", () => {
  it("未設定なら本番の接頭辞を返す", () => {
    expect(readBasePath(undefined)).toBe("/coten-atlas");
  });

  it("空文字なら本番の接頭辞を返す", () => {
    expect(readBasePath("")).toBe("/coten-atlas");
  });

  it("一段のリポジトリ名ならその値を返す", () => {
    expect(readBasePath("/coten-atlas-staging")).toBe("/coten-atlas-staging");
  });

  it("末尾に / が付いた値は throw する", () => {
    expect(() => readBasePath("/coten-atlas-staging/")).toThrow(
      "NEXT_PUBLIC_BASE_PATH",
    );
  });

  it("/ で始まらない値は throw する", () => {
    expect(() => readBasePath("coten-atlas-staging")).toThrow(
      "NEXT_PUBLIC_BASE_PATH",
    );
  });

  it("二段のパスは throw する", () => {
    expect(() => readBasePath("/coten-atlas/staging")).toThrow(
      "NEXT_PUBLIC_BASE_PATH",
    );
  });
});
