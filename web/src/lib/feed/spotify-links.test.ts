import { describe, expect, it } from "vitest";
import {
  readSpotifyCredentials,
  setSpotifyUrls,
} from "@/lib/feed/spotify-links";
import type { Episode } from "@/lib/schema/episode";
import type { SpotifyEpisode } from "@/lib/schema/spotify";

const URL_A = "https://open.spotify.com/episode/aaaa";
const URL_B = "https://open.spotify.com/episode/bbbb";
const APPLE_URL = "https://podcasts.apple.com/jp/podcast/x/id1450522865?i=1";

/**
 * 回の 1 件。
 * 結ぶ処理に影響するのは `title`・`pubDate`・`links` だけである。
 */
function episode(overrides: Partial<Episode>): Episode {
  return {
    guid: "guid-1",
    title: "【67-1】題",
    pubDate: "2026-11-09T21:00:00.000Z",
    season: 67,
    seriesId: "mongol-shurai",
    links: {},
    ...overrides,
  };
}

/** Spotify の回の 1 件。 */
function spotify(overrides: Partial<SpotifyEpisode>): SpotifyEpisode {
  return {
    title: "【67-1】題",
    releaseDate: "2026-11-09",
    url: URL_A,
    ...overrides,
  };
}

describe("setSpotifyUrls", () => {
  it("公開日と題が一致する回の links へ Spotify の URL を足し、他の基盤の URL を残す", () => {
    const result = setSpotifyUrls(
      [episode({ links: { "apple-podcasts": APPLE_URL } })],
      [spotify({})],
    );

    expect(result[0].links).toEqual({
      "apple-podcasts": APPLE_URL,
      spotify: URL_A,
    });
  });

  it("題の前後の空白と全角半角の違いを均して結ぶ", () => {
    const result = setSpotifyUrls(
      [episode({ title: "【番外編＃150】質問を  浴びせた" })],
      [spotify({ title: " 【番外編#150】質問を 浴びせた " })],
    );

    expect(result[0].links.spotify).toBe(URL_A);
  });

  it("一度入れた URL は、API の URL が違っても上書きしない", () => {
    const result = setSpotifyUrls(
      [episode({ links: { spotify: URL_B } })],
      [spotify({ url: URL_A })],
    );

    expect(result[0].links.spotify).toBe(URL_B);
  });

  it("API に無い回は、前回の links を変えない", () => {
    const result = setSpotifyUrls([episode({ links: { spotify: URL_B } })], []);

    expect(result[0].links).toEqual({ spotify: URL_B });
  });

  it("API の回が空配列（認証情報が無い・取得に失敗した）なら、どの回の links も変えない", () => {
    const episodes = [episode({}), episode({ guid: "g2" })];

    expect(setSpotifyUrls(episodes, [])).toEqual(episodes);
  });

  it("公開日が違う回は、題が同じでも結ばない", () => {
    const result = setSpotifyUrls(
      [episode({})],
      [spotify({ releaseDate: "2026-11-10" })],
    );

    expect(result[0].links).toEqual({});
  });

  it("同じ日に配信された別の題の 2 回を、それぞれの URL で結ぶ", () => {
    const result = setSpotifyUrls(
      [
        episode({ guid: "g1", title: "【特別編】前編" }),
        episode({ guid: "g2", title: "【特別編】後編" }),
      ],
      [
        spotify({ title: "【特別編】後編", url: URL_B }),
        spotify({ title: "【特別編】前編", url: URL_A }),
      ],
    );

    expect(result.map(({ links }) => links.spotify)).toEqual([URL_A, URL_B]);
  });

  it("同じ日に同じ題の 2 回が API にあるときは、結ばない", () => {
    const result = setSpotifyUrls(
      [episode({})],
      [spotify({ url: URL_A }), spotify({ url: URL_B })],
    );

    expect(result[0].links).toEqual({});
  });

  it("同じ日に同じ題の 2 回が episodes にあるときは、どちらも結ばない", () => {
    const result = setSpotifyUrls(
      [episode({ guid: "g1" }), episode({ guid: "g2" })],
      [spotify({})],
    );

    expect(result.every(({ links }) => links.spotify === undefined)).toBe(true);
  });
});

describe("readSpotifyCredentials", () => {
  it("2 つの変数が揃っていれば認証情報を返す", () => {
    expect(
      readSpotifyCredentials({
        SPOTIFY_CLIENT_ID: "id",
        SPOTIFY_CLIENT_SECRET: "secret",
      }),
    ).toEqual({ clientId: "id", clientSecret: "secret" });
  });

  it("どちらかが無いか空なら null を返す", () => {
    expect(readSpotifyCredentials({ SPOTIFY_CLIENT_ID: "id" })).toBeNull();
    expect(
      readSpotifyCredentials({
        SPOTIFY_CLIENT_ID: "id",
        SPOTIFY_CLIENT_SECRET: "",
      }),
    ).toBeNull();
  });
});
