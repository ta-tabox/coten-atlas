/**
 * Spotify の Web API から、番組の回の URL を取得する。
 * ネットワークを叩く境界で、応答は `parseSpotifyToken`・`parseSpotifyEpisodesPage` を通した `SpotifyEpisode` の配列にして返す。
 * 回を `links` へ結ぶ処理と、認証情報を環境変数から読む処理は持たず、`src/lib/feed/spotify-links.ts` が持つ。
 *
 * 取得は二つに分ける。
 * - `fetchSpotifyLatest`: 最新の 50 回だけ（定期実行の同期）
 * - `fetchSpotifyUnlinked`: URL を持たない回の公開日までさかのぼる（`pnpm sync --backfill`）
 *
 * 認証情報が無いか取得に失敗したら、標準エラーへ警告を出して空配列を返す。
 * Spotify は回の URL を足すだけの任意の情報源なので、呼び出し側は処理を続けられ、回の `links` は前回の値のまま残る。
 */

import {
  listUnlinkedSpotifyEpisodes,
  readSpotifyCredentials,
  type SpotifyCredentials,
} from "@/lib/feed/spotify-links";
import type { Episode } from "@/lib/schema/episode";
import {
  parseSpotifyEpisodesPage,
  parseSpotifyToken,
  type SpotifyEpisode,
} from "@/lib/schema/spotify";

const SHOW_ID = "3qiAapMhh8UgWVfDWTSq2f";

const TOKEN_URL = "https://accounts.spotify.com/api/token";

/**
 * 回の一覧の最初のページの URL。
 * `market` と `limit=50` を外さない。
 */
const FIRST_PAGE_URL = `https://api.spotify.com/v1/shows/${SHOW_ID}/episodes?market=JP&limit=50`;

/**
 * 取得を諦めるまでの時間。
 * 応答を返さない相手に当たったとき、待ち続けると同期が終わりも失敗もしない状態で止まる。
 */
const FETCH_TIMEOUT_MS = 60_000;

/**
 * `response` が 2xx でなければ throw し、2xx なら本文を JSON として読んで返す。
 * JSON として読めなければ throw する。
 */
async function readJsonResponse(
  response: Response,
  label: string,
): Promise<unknown> {
  if (!response.ok) {
    throw new Error(
      `Spotify の${label}を取得できない: ${response.status} ${response.statusText}`,
    );
  }

  return response.json().catch((cause: unknown) => {
    throw new Error(`Spotify の${label}が JSON として読めない`, { cause });
  });
}

/**
 * Client Credentials フローで、アクセストークンを取得する。
 * 応答が 2xx でなければ、スキーマに合わなければ throw する。
 */
async function fetchAccessToken({
  clientId,
  clientSecret,
}: SpotifyCredentials): Promise<string> {
  const basic = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: {
      Authorization: `Basic ${basic}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ grant_type: "client_credentials" }),
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });

  const body = await readJsonResponse(response, "トークン");

  return parseSpotifyToken(body);
}

/** 取得に失敗した理由を標準エラーへ警告として書く。 */
function warnFetchFailure(error: unknown): void {
  console.error(
    `Spotify の回の一覧を取得できず、取得できなかった分の links を更新しない: ${error instanceof Error ? error.message : String(error)}`,
  );
}

/**
 * 回の一覧の取得を止める条件。
 * `maxPages` ページに届くか、`sinceDate` より前の公開日の回を含むページに届くまで取得する。
 */
type PageLimit = {
  maxPages: number;
  /**
   * `YYYY-MM-DD`。
   * 一覧は新しい順なので、この日より前の回が出たページで止める。
   */
  sinceDate?: string;
};

/**
 * 回の一覧を、最初のページから `limit` に届くまで取得して返す。
 * 最後のページに届いたら、そこで止める。
 *
 * ページの取得に失敗したら、警告を出し、そこまでに取得した回を返す。
 * 一覧は多くのページに分かれるので、途中の失敗で取得済みの回を捨てると、次の実行が最初から取り直す。
 */
async function fetchEpisodePages(
  token: string,
  { maxPages, sinceDate }: PageLimit,
): Promise<SpotifyEpisode[]> {
  const episodes: SpotifyEpisode[] = [];
  let url: string | null = FIRST_PAGE_URL;

  for (let page = 0; page < maxPages && url !== null; page += 1) {
    try {
      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      });
      const body = await readJsonResponse(response, "回の一覧");
      const parsed = parseSpotifyEpisodesPage(body);

      episodes.push(...parsed.episodes);
      url = parsed.nextUrl;

      if (
        sinceDate !== undefined &&
        parsed.episodes.some(({ releaseDate }) => releaseDate < sinceDate)
      ) {
        break;
      }
    } catch (error) {
      warnFetchFailure(error);

      break;
    }
  }

  return episodes;
}

/**
 * 環境変数の認証情報で、回の一覧を `limit` に届くまで取得する。
 * 認証情報が無いかトークンの取得に失敗したら、警告を出して空配列を返す。
 */
async function fetchSpotifyEpisodes(
  limit: PageLimit,
): Promise<SpotifyEpisode[]> {
  const credentials = readSpotifyCredentials(process.env);

  if (credentials === null) {
    console.error(
      "SPOTIFY_CLIENT_ID・SPOTIFY_CLIENT_SECRET が未設定なので、Spotify の links を更新しない（設定は docs/HARNESS.md §5）",
    );

    return [];
  }

  try {
    const token = await fetchAccessToken(credentials);

    return await fetchEpisodePages(token, limit);
  } catch (error) {
    warnFetchFailure(error);

    return [];
  }
}

/**
 * 最新の 50 回を取得する。
 * 新しく配信された回の URL を、定期実行の同期が足すために使う。
 */
export async function fetchSpotifyLatest(): Promise<SpotifyEpisode[]> {
  return fetchSpotifyEpisodes({ maxPages: 1 });
}

/**
 * URL を持たない回（`episodes`）のうち最も古い回の公開日まで、回の一覧をさかのぼって取得する。
 * 取得済みの URL を取り直さないために、URL を持たない回が無ければ API を叩かない。
 * 最新の 50 回より前の回の URL を、`pnpm sync --backfill` が足すために使う。
 */
export async function fetchSpotifyUnlinked(
  episodes: readonly Episode[],
): Promise<SpotifyEpisode[]> {
  const sinceDate = listUnlinkedSpotifyEpisodes(episodes)
    .map(({ pubDate }) => pubDate.slice(0, 10))
    .sort()[0];

  if (sinceDate === undefined) {
    return [];
  }

  return fetchSpotifyEpisodes({
    maxPages: Number.POSITIVE_INFINITY,
    sinceDate,
  });
}
