import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchAppleBackfill } from "@scripts/apple-podcasts";
import type { Episode } from "@/lib/schema/episode";

const COLLECTION_ID = 1450522865;

/**
 * 検索の対象にする回。
 * 検索に効くのは `guid` と `title` だけである。
 */
const TARGET: Episode = {
  guid: "guid-target",
  title: "【1-1】検索する回",
  pubDate: "2026-01-01T21:00:00.000Z",
  season: 1,
  seriesId: null,
  links: {},
};

/** Search API の応答の 1 回。 */
function row(guid: string, id: number) {
  return {
    kind: "podcast-episode",
    collectionId: COLLECTION_ID,
    episodeGuid: guid,
    trackViewUrl: `https://podcasts.apple.com/jp/podcast/x/id${COLLECTION_ID}?i=${id}`,
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("fetchAppleBackfill", () => {
  it("検索結果のうち guid が一致する回だけを返し、検索語に近い他の回を混ぜない", async () => {
    const response = { results: [row("guid-other", 1), row("guid-target", 2)] };

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(JSON.stringify(response))),
    );

    expect(await fetchAppleBackfill([TARGET])).toEqual([
      {
        guid: "guid-target",
        url: `https://podcasts.apple.com/jp/podcast/x/id${COLLECTION_ID}?i=2`,
      },
    ]);
  });

  it("検索に失敗した回は、警告を出して読み飛ばす", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("{}", { status: 500 })),
    );

    expect(await fetchAppleBackfill([TARGET])).toEqual([]);
    expect(error).toHaveBeenCalledWith(expect.stringContaining("500"));
  });
});
