import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchSpotifyAll, fetchSpotifyLatest } from "@scripts/spotify";

/** 認証情報の環境変数を設定する。 */
function stubCredentials(): void {
  vi.stubEnv("SPOTIFY_CLIENT_ID", "id");
  vi.stubEnv("SPOTIFY_CLIENT_SECRET", "secret");
}
const NEXT = "https://api.spotify.com/v1/shows/x/episodes?offset=50";

/**
 * 応答の抜粋の 1 回。
 * 取得の検査に効くのは `name`・`release_date`・`external_urls` だけである。
 */
function item(id: string, name: string) {
  return {
    name,
    release_date: "2026-11-25",
    external_urls: { spotify: `https://open.spotify.com/episode/${id}` },
  };
}

/** `body` を JSON で返す応答。 */
function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status });
}

/** トークンの応答の後に、2 ページの回の一覧を返す `fetch` の代役。 */
function twoPageFetch() {
  return vi
    .fn()
    .mockResolvedValueOnce(json({ access_token: "token" }))
    .mockResolvedValueOnce(json({ items: [item("a", "一"), null], next: NEXT }))
    .mockResolvedValueOnce(json({ items: [item("b", "二")], next: null }));
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("fetchSpotifyAll", () => {
  it("next をたどって全ページの回を集め、null の要素を読み飛ばす", async () => {
    const fetchMock = twoPageFetch();

    stubCredentials();
    vi.stubGlobal("fetch", fetchMock);

    const episodes = await fetchSpotifyAll();

    expect(episodes.map(({ url }) => url)).toEqual([
      "https://open.spotify.com/episode/a",
      "https://open.spotify.com/episode/b",
    ]);
    expect(fetchMock.mock.calls[2][0]).toBe(NEXT);
    expect(fetchMock.mock.calls[1][1].headers.Authorization).toBe(
      "Bearer token",
    );
  });
});

describe("fetchSpotifyLatest", () => {
  it("最初のページだけを取得し、次のページを取得しない", async () => {
    const fetchMock = twoPageFetch();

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
