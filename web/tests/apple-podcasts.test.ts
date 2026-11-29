import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchAppleAll } from "@scripts/apple-podcasts";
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

/**
 * URL ごとに応答を返す `fetch` の代役。
 * lookup API と Search API を見分ける。
 */
function stubFetch(lookupRows: unknown[], searchRows: unknown[], status = 200) {
  const fetchMock = vi.fn((url: string) =>
    Promise.resolve(
      url.includes("/lookup")
        ? new Response(JSON.stringify({ results: lookupRows }))
        : new Response(JSON.stringify({ results: searchRows }), { status }),
    ),
  );

  vi.stubGlobal("fetch", fetchMock);

  return fetchMock;
}

describe("fetchAppleAll", () => {
  it("lookup API が返した回に加え、検索結果のうち guid が一致する回だけを返す", async () => {
    stubFetch(
      [row("guid-latest", 1)],
      [row("guid-other", 2), row("guid-target", 3)],
    );

    const episodes = await fetchAppleAll([
      { ...TARGET, guid: "guid-latest" },
      TARGET,
    ]);

    expect(episodes.map(({ guid }) => guid)).toEqual([
      "guid-latest",
      "guid-target",
    ]);
  });

  it("lookup API が返した回は検索しない", async () => {
    const fetchMock = stubFetch([row("guid-target", 1)], []);

    await fetchAppleAll([TARGET]);

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("検索に失敗した回は、警告を出して読み飛ばす", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});

    stubFetch([], [], 500);

    expect(await fetchAppleAll([TARGET])).toEqual([]);
    expect(error).toHaveBeenCalledWith(expect.stringContaining("500"));
  });
});
