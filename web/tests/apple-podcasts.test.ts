import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchAppleUnlinked } from "@scripts/sync/apple-podcasts";
import type { Episode } from "@/lib/schema/episode";

const COLLECTION_ID = 1450522865;
const URL_LINKED = "https://podcasts.apple.com/jp/podcast/x/id1450522865?i=9";

/**
 * 検索の対象にする回。
 * 検索に影響するのは `guid` と `title` だけである。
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

describe("fetchAppleUnlinked", () => {
  it("検索結果のうち guid が一致する回だけを返し、検索語に近い他の回を混ぜない", async () => {
    const response = { results: [row("guid-other", 1), row("guid-target", 2)] };

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(JSON.stringify(response))),
    );

    const episodes = await fetchAppleUnlinked([TARGET]);

    expect(episodes.map(({ guid }) => guid)).toEqual(["guid-target"]);
  });

  it("URL を持つ回は検索せず、持たない回が無ければ API を叩かない", async () => {
    const fetchMock = vi.fn();

    vi.stubGlobal("fetch", fetchMock);

    const linked = { ...TARGET, links: { "apple-podcasts": URL_LINKED } };

    expect(await fetchAppleUnlinked([linked])).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("検索に失敗した回は、警告を出して読み飛ばす", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("{}", { status: 500 })),
    );

    expect(await fetchAppleUnlinked([TARGET])).toEqual([]);
    expect(error).toHaveBeenCalledWith(expect.stringContaining("500"));
  });
});
