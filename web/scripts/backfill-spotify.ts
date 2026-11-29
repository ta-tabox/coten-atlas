/**
 * Spotify の回の URL をまだ持たない回に、全回の取得で URL を補い、`catalog/episodes.json` を書き直す。
 * 定期実行の同期が取る最新の 50 回より前の回の URL を埋める補完で、`pnpm backfill-spotify` で回す。
 * 認証情報は GitHub Actions にだけ置くので、`.github/workflows/sync.yml` の手動の起動が、入力 `backfill_spotify` を選んだときに回す。
 *
 * RSS は取得せず、`episodes.json` の回のうち `links.spotify` を持たない回だけを書き換える。
 * 認証情報が無いか取得に失敗したときは、何も書き換えずに終わる。
 * 続きは同じコマンドを再び回せば、URL を持たない回に対してだけ結ぶ。
 */

import { assertCatalogDir, EPISODES_FILE } from "@scripts/catalog-files";
import { readJsonFile, writeJsonFile } from "@scripts/json-file";
import { fetchSpotifyAll } from "@scripts/spotify";
import { setSpotifyUrls } from "@/lib/feed/spotify-links";
import { type Episode, parseEpisodes } from "@/lib/schema/episode";

/** `links.spotify` を持たない回の数を返す。 */
function countUnlinked(episodes: readonly Episode[]): number {
  return episodes.filter(({ links }) => links.spotify === undefined).length;
}

/**
 * 全回を取得して URL を持たない回へ結び、`episodes.json` へ書いて、標準出力へ件数を書く。
 * URL を持たない回が無ければ、何も取得せず書き出しもしない。
 */
async function main(): Promise<void> {
  assertCatalogDir();

  const previous = parseEpisodes(readJsonFile(EPISODES_FILE));
  const before = countUnlinked(previous.episodes);

  if (before === 0) {
    console.log("Spotify の回の URL を持たない回は無い");

    return;
  }

  const spotifyEpisodes = await fetchSpotifyAll(process.env);
  const episodes = setSpotifyUrls(previous.episodes, spotifyEpisodes);

  writeJsonFile(
    EPISODES_FILE,
    parseEpisodes({ syncedAt: previous.syncedAt, episodes }),
  );

  console.log(
    `URL を持たない回 取得前 ${before} 件 → 取得後 ${countUnlinked(episodes)} 件`,
  );
}

await main();
