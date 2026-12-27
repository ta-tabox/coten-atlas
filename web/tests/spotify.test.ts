import { afterEach, describe, expect, it, vi } from "vitest";
import {
  fetchSpotifyLatest,
  fetchSpotifyUnlinked,
} from "@scripts/sync/spotify";
import type { Episode } from "@/lib/schema/episode";

/** 認証情報の環境変数を設定する。 */
function stubCredentials(): void {
  vi.stubEnv("SPOTIFY_CLIENT_ID", "id");
  vi.stubEnv("SPOTIFY_CLIENT_SECRET", "secret");
}
const NEXT = "https://api.spotify.com/v1/shows/x/episodes?offset=50";

/**
 * 応答の抜粋の 1 回。
 * 取得の検査に影響するのは `name`・`release_date`・`external_urls` だけである。
 */
function item(id: string, name: string, releaseDate = "2026-11-25") {
  return {
    name,
    release_date: releaseDate,
    external_urls: { spotify: `https://open.spotify.com/episode/${id}` },
  };
}

/** `body` を JSON で返す応答。 */
function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status });
}

/** トークンの応答の後に、公開日の新しい順に 3 ページの回の一覧を返す `fetch` の代役。 */
function threePageFetch() {
  return vi
    .fn()
    .mockResolvedValueOnce(json({ access_token: "token" }))
    .mockResolvedValueOnce(json({ items: [item("a", "一"), null], next: NEXT }))
    .mockResolvedValueOnce(
      json({ items: [item("b", "二", "2026-11-10")], next: NEXT }),
    )
    .mockResolvedValueOnce(
      json({ items: [item("c", "三", "2026-10-01")], next: null }),
    );
}

/**
 * Spotify の URL を持たない回。
 * 取得を止める公開日にだけ影響する。
 */
function unlinkedEpisode(pubDate: string): Episode {
  return {
    guid: "guid-1",
    title: "題",
    pubDate,
    season: null,
    seriesId: null,
    links: {},
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("fetchSpotifyUnlinked", () => {
  it("URL を持たない回の公開日より前の回に届いたページで止め、null の要素を読み飛ばす", async () => {
    const fetchMock = threePageFetch();

    stubCredentials();
    vi.stubGlobal("fetch", fetchMock);

    const episodes = await fetchSpotifyUnlinked([
      unlinkedEpisode("2026-11-20T21:00:00.000Z"),
    ]);

    expect(episodes.map(({ url }) => url)).toEqual([
      "https://open.spotify.com/episode/a",
      "https://open.spotify.com/episode/b",
    ]);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(fetchMock.mock.calls[2][0]).toBe(NEXT);
    expect(fetchMock.mock.calls[1][1].headers.Authorization).toBe(
      "Bearer token",
    );
  });

  it("URL を持たない回が最後のページにしか届かない古さなら、最後のページまで取得する", async () => {
    const fetchMock = threePageFetch();

    stubCredentials();
    vi.stubGlobal("fetch", fetchMock);

    const episodes = await fetchSpotifyUnlinked([
      unlinkedEpisode("2026-09-01T21:00:00.000Z"),
    ]);

    expect(episodes).toHaveLength(3);
  });

  it("URL を持たない回が無ければ、API を叩かない", async () => {
    const fetchMock = vi.fn();

    stubCredentials();
    vi.stubGlobal("fetch", fetchMock);

    const linked = {
      ...unlinkedEpisode("2026-11-20T21:00:00.000Z"),
      links: { spotify: "https://open.spotify.com/episode/z" },
    };

    expect(await fetchSpotifyUnlinked([linked])).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("fetchSpotifyUnlinked（途中の失敗）", () => {
  it("途中のページの取得に失敗したら、警告を出し、そこまでに取得した回を返す", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json({ access_token: "token" }))
      .mockResolvedValueOnce(json({ items: [item("a", "一")], next: NEXT }))
      .mockResolvedValueOnce(json({}, 429));

    stubCredentials();
    vi.stubGlobal("fetch", fetchMock);

    const episodes = await fetchSpotifyUnlinked([
      unlinkedEpisode("2026-01-01T21:00:00.000Z"),
    ]);

    expect(episodes.map(({ url }) => url)).toEqual([
      "https://open.spotify.com/episode/a",
    ]);
    expect(error).toHaveBeenCalledWith(expect.stringContaining("429"));
  });
});

describe("fetchSpotifyLatest", () => {
  it("最初のページだけを取得し、次のページを取得しない", async () => {
    const fetchMock = threePageFetch();

    stubCredentials();
    vi.stubGlobal("fetch", fetchMock);

    const episodes = await fetchSpotifyLatest();

    expect(episodes).toHaveLength(1);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("認証情報が無ければ、API を叩かず、標準エラーへ理由を出して空配列を返す", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const fetchMock = vi.fn();

    vi.stubEnv("SPOTIFY_CLIENT_ID", "");
    vi.stubEnv("SPOTIFY_CLIENT_SECRET", "");
    vi.stubGlobal("fetch", fetchMock);

    expect(await fetchSpotifyLatest()).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(error).toHaveBeenCalledWith(
      expect.stringContaining("SPOTIFY_CLIENT_ID"),
    );
  });

  it("取得に失敗したら、標準エラーへ理由を出して空配列を返す", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});

    stubCredentials();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(json({}, 401)));

    expect(await fetchSpotifyLatest()).toEqual([]);
    expect(error).toHaveBeenCalledWith(expect.stringContaining("401"));
  });
});
