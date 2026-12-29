import { describe, expect, it } from "vitest";
import { getDuplicates } from "@/lib/schema/duplicates";

describe("getDuplicates", () => {
  it("重複が無ければ空を返す", () => {
    expect(getDuplicates(["a", "b", "c"])).toEqual([]);
  });

  it("二度使われた値を検出する", () => {
    expect(getDuplicates(["a", "b", "a"])).toEqual(["a"]);
  });

  it("三度以上使われた値も 1 回だけ返す", () => {
    expect(getDuplicates(["a", "a", "a", "b", "b"])).toEqual(["a", "b"]);
  });
});
