/**
 * 公式 RSS を引いて `catalog/episodes.json` を書き直し、未割当の内訳を標準出力へ出す。
 *
 * ここが持つのは同期の段取りだけである。
 * フィードの読み方は `src/lib/feed/parse.ts`、割当の規則は同 `assign.ts`、JSON の読み書きは `json-file.ts` が持つ。
 * どのファイルをどの順で読み書きするかを決めるのがこの層の仕事で、その順序は main を上から読めば追える。
 *
 * `episodes.json` はフィードから毎回組み直す。
 * 自動層なので人手の加筆を前提にせず、次のように決める。
 * - シリーズの割当: `series.json` と `season-corrections.json` の現状から決め直す
 * - 未割当: 溜める置き場を持たない
 * - 各回の `links`: 前回の `episodes.json` の同じ guid の回から引き継ぐ（理由は `src/lib/feed/episode.ts` が持つ）
 *   - Apple Podcasts: lookup API が返した回だけ書き換える
 *   - Spotify: 最新の 50 回のうち、URL を持たない回にだけ書く
 *
 * `--backfill` を渡すと、最新の取得の代わりに、URL を持たない古い回だけの URL を取得する。
 * 取得済みの URL は取り直さない。
 * - Apple Podcasts: URL を持たない回を題で 1 回ずつ Search API へ検索する
 * - Spotify: URL を持たない回のうち最も古い回の公開日まで、回の一覧をさかのぼる
 *
 * 基盤を足すときは、取得（最新と補完）を境界のモジュールへ置き、ここで同じ形に並べる。
 *
 * 前回との差分を取るのは、新着を数えるためと、割当が外れた回と別のシリーズへ移った回を報せるためである。
 *
 * 次の二つの引数を両方渡したときだけ、シリーズが無いシリーズ番号について、起票するシーズン調査の issue の題と本文を書き出す。
 * - `--existing-issue-titles <ファイル>`（入力）: 既存の issue の題を並べた JSON で、題に `（season <N>）` を含む issue が在るシリーズ番号は書き出さない
 * - `--survey-issues-out <ファイル>`（出力）: 起票する issue の題と本文を書く JSON で、起票は `.github/workflows/sync.yml` が 1 件ごとに `gh issue create` で行う
 *
 * `--report-out <ファイル>`（出力）を渡すと、前回の `episodes.json` との差（新しい回・割当が変わった回・消えた回）を、同期の PR の本文に載せる Markdown で書く。
 *
 * 失敗は無視せず、throw する。
 * 空の結果を正常な差分として書くと、フィードが壊れた日に `episodes.json` が消える。
 *
 * `pnpm check` の連鎖には入れない。
 * ネットワークへ出るので、配信元が停止している日に検査が失敗する。
 *
 * 入口は `pnpm sync`。
 */

import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import * as z from "zod";
import {
  fetchAppleLookup,
  fetchAppleUnlinked,
} from "@scripts/sync/apple-podcasts";
import {
  assertCatalogDir,
  EPISODES_FILE,
  SEASON_CORRECTIONS_FILE,
  SERIES_FILE,
} from "@scripts/sync/catalog-files";
import { readJsonFile, writeJsonFile } from "@scripts/sync/json-file";
import {
  fetchSpotifyLatest,
  fetchSpotifyUnlinked,
} from "@scripts/sync/spotify";
import { getPresentEnd } from "@/lib/era/scale";
import { setAppleUrls } from "@/lib/feed/apple-links";
import {
  getSeasonKey,
  getSeriesId,
  listUncorrectedSeasonMismatches,
} from "@/lib/feed/assign";
import { type Assignment, toEpisode } from "@/lib/feed/episode";
import { parseFeed } from "@/lib/feed/parse";
import type { FeedItem } from "@/lib/feed/schema";
import { setSpotifyUrls } from "@/lib/feed/spotify-links";
import { toSurveyIssue } from "@/lib/feed/survey-issue";
import { formatSyncReport } from "@/lib/feed/sync-report";
import {
  listUncreatedSeasons,
  listUnreportedSeasons,
} from "@/lib/feed/uncreated-seasons";
import { type Episode, parseEpisodes } from "@/lib/schema/episode";
import {
  parseSeasonCorrections,
  type SeasonCorrectionList,
} from "@/lib/schema/season-correction";
import { parseSeries, type SeriesList } from "@/lib/schema/series";

/**
 * 公式 RSS の在り処。
 * Apple Podcasts の lookup API の応答の feedUrl の欄の値で、同期は lookup API を経由せずこの URL を直接叩く。
 */
const FEED_URL = "https://anchor.fm/s/8c2088c/podcast/rss";

/**
 * 取得を諦めるまでの時間。
 * 応答を返さない配信元に当たったとき、待ち続けると同期が終わりも失敗もしない状態で止まる。
 * フィードの取得は数秒で終わるので、桁が違えば異常と見てよい。
 */
const FETCH_TIMEOUT_MS = 60_000;

/**
 * RSS を取ってくる。
 * 応答が 2xx でなければ投げる。
 */
async function fetchFeed(url: string): Promise<string> {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new Error(
      `RSS を取得できない: ${response.status} ${response.statusText} (${url})`,
    );
  }

  return response.text();
}

/**
 * 人間が書いたシリーズ一覧を読む。
 * 割当はこの中身の `season`・`episodeGuids`・`feedSeriesName` と照合するので、どれにも当たらないエピソードは未割当になる。
 *
 * ファイルがまだ無い日は、失敗にせず空のシリーズ一覧として扱う。
 * シリーズを 1 件も書いていない段階でも同期が通ることが、人間がシリーズを書き始める入口になる。
 */
function readSeries(file: string): SeriesList {
  if (!fs.existsSync(file)) {
    console.error(
      `${path.relative(process.cwd(), file)} がまだ無いので、全件を未割当として扱う`,
    );

    return [];
  }

  return parseSeries(readJsonFile(file), getPresentEnd(new Date()));
}

/**
 * 前回の同期が書き出したエピソード一覧を読み、guid からその回を取得できる対応表にして返す。
 * ファイルがまだ無い初回は空の対応表になり、フィードの全件が新着として扱われる。
 *
 * 同期は対応表から次の 3 つを読む。
 * - 鍵（guid）の有無: その回が新着か
 * - 値の `seriesId`: 前回付いていた割当が外れたり、別のシリーズへ移ったりしていないか
 * - 値の `links`: 次の `episodes.json` へ引き継ぐ配信リンク
 */
function readPreviousEpisodes(file: string): Map<string, Episode> {
  if (!fs.existsSync(file)) {
    return new Map();
  }

  const previous = parseEpisodes(readJsonFile(file));

  return new Map(previous.episodes.map((episode) => [episode.guid, episode]));
}

/**
 * 前回の同期で `guid` の回に付いていた seriesId を返す。
 * 前回に無い回と、前回は未割当だった回は null を返す。
 */
function getPreviousSeriesId(
  previous: ReadonlyMap<string, Episode>,
  guid: string,
): string | null {
  return previous.get(guid)?.seriesId ?? null;
}

/**
 * フィードから消えた回を報せる。
 *
 * `episodes.json` は毎回組み直すので、フィードが一部しか返さなかった日には黙って回が消える。
 * 消えること自体を止めはしないが、気付ける形にはしておく。
 */
function warnDisappeared(
  items: FeedItem[],
  previous: ReadonlyMap<string, Episode>,
): void {
  const present = new Set(items.map((item) => item.guid));
  const disappeared = [...previous.keys()].filter((guid) => !present.has(guid));

  if (disappeared.length > 0) {
    console.error(
      `前回あった ${disappeared.length} 件がフィードに無い: ${disappeared.join(", ")}`,
    );
  }
}

/**
 * `season-corrections.json` の行のうち、`guid` がフィードのどの回にも無い行を報せる。
 *
 * guid を書き間違えた行も、フィードから消えた回の行も、どの回の割当にも影響しないまま残る。
 */
function warnUnmatchedCorrections(
  items: FeedItem[],
  corrections: SeasonCorrectionList,
): void {
  const present = new Set(items.map((item) => item.guid));
  const unmatched = corrections.filter(({ guid }) => !present.has(guid));

  if (unmatched.length > 0) {
    console.error(
      `season-corrections.json の ${unmatched.length} 行の guid がフィードに無い: ${unmatched
        .map(({ guid }) => guid)
        .join(", ")}`,
    );
  }
}

/**
 * シリーズの `episodeGuids` のうち、そのシリーズに割り当たった回が無い guid を報せる。
 *
 * guid を書き間違えたときと、その回が番外編か、season が決まって別の割当になったときに起き、シリーズの回が欠けたまま残る。
 */
function warnUnmatchedEpisodeGuids(
  assignments: Assignment[],
  series: SeriesList,
): void {
  const seriesIdByGuid = new Map(
    assignments.map(({ item, seriesId }) => [item.guid, seriesId]),
  );
  const unmatched = series.flatMap(({ id, episodeGuids = [] }) =>
    episodeGuids
      .filter((guid) => seriesIdByGuid.get(guid) !== id)
      .map((guid) => `${guid}（${id}）`),
  );

  if (unmatched.length > 0) {
    console.error(
      `series.json の episodeGuids のうち、シリーズに割り当たらない guid が ${unmatched.length} 件ある: ${unmatched.join(", ")}`,
    );
  }
}

/**
 * 前回は付いていた seriesId が外れた回を報せる。
 *
 * サマリは未割当の数しか出さないので、割当が外れた回はその数に紛れる。
 * `series.json` から `season`・`episodeGuids`・`feedSeriesName` を消したり書き換えたりすると起きるので、黙って直すと地図からその回が消えたことに気付けない。
 */
function warnLostAssignments(
  assignments: Assignment[],
  previous: ReadonlyMap<string, Episode>,
): void {
  const lost = assignments.filter(
    ({ item, seriesId }) =>
      seriesId === null && getPreviousSeriesId(previous, item.guid) !== null,
  );

  if (lost.length > 0) {
    console.error(
      `前回付いていた seriesId が外れた回が ${lost.length} 件ある: ${lost
        .map(({ item }) => item.guid)
        .join(", ")}`,
    );
  }
}

/**
 * 前回付いていた seriesId が、別のシリーズの id へ変わった回を報せる。
 *
 * 別のシリーズへ移った回は未割当の数にも `warnLostAssignments` にも現れない。
 * 割当の規則や `season-corrections.json` を直すと起きるので、黙って直すと回が別のシリーズの一覧へ移ったことに気付けない。
 */
function warnReassigned(
  assignments: Assignment[],
  previous: ReadonlyMap<string, Episode>,
): void {
  const reassigned = assignments.filter(({ item, seriesId }) => {
    const previousSeriesId = getPreviousSeriesId(previous, item.guid);

    return (
      seriesId !== null &&
      previousSeriesId !== null &&
      seriesId !== previousSeriesId
    );
  });

  if (reassigned.length > 0) {
    console.error(
      `前回と別のシリーズへ割り当たった回が ${reassigned.length} 件ある: ${reassigned
        .map(
          ({ item, seriesId }) =>
            `${item.guid}（${getPreviousSeriesId(previous, item.guid)} → ${seriesId}）`,
        )
        .join(", ")}`,
    );
  }
}

/**
 * 題名が `【NN-M】` で始まらず、`itunes:season` で割り当てた回を報せる。
 *
 * 題名の書式が変わった回は `itunes:season` で割り当たり続けるので、フィードの番号が誤っていても未割当の数には現れない。
 * 番号を確かめた回は `catalog/season-corrections.json` に行を足すと、割当が訂正表から決まり、この警告から外れる。
 */
function warnFeedSeasonAssignments(assignments: Assignment[]): void {
  const fromFeed = assignments.filter(({ key }) => key.source === "feed");

  if (fromFeed.length > 0) {
    console.error(
      `題名が【NN-M】で始まらず、itunes:season で割り当てた回が ${fromFeed.length} 件ある（番号を確かめたら catalog/season-corrections.json に行を足すと、この警告から外れる）: ${fromFeed
        .map(({ item }) => `${item.guid}（${item.title}）`)
        .join(", ")}`,
    );
  }
}

/**
 * 題名の `NN` と `itunes:season` が食い違うのに、`season-corrections.json` に行が無い回を報せる。
 *
 * 食い違う回は題名の `NN` で割り当たるので、題名の方が誤っていると、訂正表へ行を足すまで誤ったシリーズに入ったまま残る。
 */
function warnSeasonMismatches(
  items: FeedItem[],
  corrections: SeasonCorrectionList,
): void {
  const mismatches = listUncorrectedSeasonMismatches(items, corrections);

  if (mismatches.length > 0) {
    console.error(
      `題名の NN と itunes:season が食い違い、訂正表に無い回が ${mismatches.length} 件ある: ${mismatches
        .map(
          (item) =>
            `${item.guid}（itunes:season ${item.season}、${item.title}）`,
        )
        .join(", ")}`,
    );
  }
}

/**
 * 数え上げたサマリを標準出力へ書く。
 *
 * 未割当は二つに割る。
 * 規則で確定した分は `series.json` を埋めても減らないので、一つの数に混ぜると進捗が読めない。
 */
function reportSummary(assignments: Assignment[], added: Assignment[]): void {
  const unassigned = assignments.filter(({ seriesId }) => seriesId === null);
  const settledByRule = unassigned.filter(({ key }) => key.season === null);
  const uncreated = listUncreatedSeasons(assignments);
  const awaitingEpisodeCount = uncreated.reduce(
    (total, { episodeCount }) => total + episodeCount,
    0,
  );

  console.log(
    `フィード ${assignments.length} 件 / 新規 ${added.length} 件 / 割当 ${assignments.length - unassigned.length} 件 / 未割当 ${unassigned.length} 件`,
  );
  console.log(
    `  規則で確定      ${settledByRule.length} 件（season が決まらず guid もシリーズ名も当たらない回・番外編・訂正表で外した回）`,
  );
  console.log(
    `  シリーズ未作成  ${awaitingEpisodeCount} 件（season ${uncreated.length} 件）`,
  );
}

/**
 * Apple Podcasts の回の URL を持つ回と持たない回の数を標準出力へ書く。
 * 持たない回は、Apple Podcasts のボタンが番組のページを開く回である。
 */
function reportAppleSummary(episodes: readonly Episode[]): void {
  const linked = episodes.filter(
    ({ links }) => links["apple-podcasts"] !== undefined,
  );

  console.log(
    `Apple Podcasts の回の URL  ${linked.length} 件 / 結べなかった回 ${episodes.length - linked.length} 件`,
  );
}

/**
 * Spotify の回の URL を持つ回と持たない回の数を標準出力へ書く。
 * 持たない回は、Spotify のボタンが番組のページを開く回である。
 */
function reportSpotifySummary(episodes: readonly Episode[]): void {
  const linked = episodes.filter(({ links }) => links.spotify !== undefined);

  console.log(
    `Spotify の回の URL  ${linked.length} 件 / 結べなかった回 ${episodes.length - linked.length} 件`,
  );
}

/**
 * シーズン調査の issue を書き出すときの、入力と出力のファイルのパス。
 * `readSyncOptions` が作り、`writeSurveyIssues` へ渡す。
 */
type SurveyIssueOptions = {
  existingIssueTitlesFile: string;
  surveyIssuesOutFile: string;
};

/**
 * コマンドの引数（`args`）から読んだ、書き出しの指定。
 * `readSyncOptions` が作り、`main` が書き出しの要否を決めるのに使う。
 * `surveyIssue` と `reportOutFile` は、渡されなければ null である。
 */
type SyncOptions = {
  surveyIssue: SurveyIssueOptions | null;
  reportOutFile: string | null;
  backfill: boolean;
};

/**
 * コマンドの引数（`args`）から、シーズン調査の issue と同期の差の Markdown を書き出すときのファイルのパスを読む。
 * `--existing-issue-titles` と `--survey-issues-out` の片方だけなら、両方を渡すよう添えて throw する。
 */
function readSyncOptions(args: readonly string[]): SyncOptions {
  const { values } = parseArgs({
    args: [...args],
    options: {
      "existing-issue-titles": { type: "string" },
      "survey-issues-out": { type: "string" },
      "report-out": { type: "string" },
      backfill: { type: "boolean" },
    },
  });
  const existingIssueTitlesFile = values["existing-issue-titles"];
  const surveyIssuesOutFile = values["survey-issues-out"];
  const reportOutFile = values["report-out"] ?? null;
  const backfill = values.backfill ?? false;

  if (
    existingIssueTitlesFile === undefined &&
    surveyIssuesOutFile === undefined
  ) {
    return { surveyIssue: null, reportOutFile, backfill };
  }

  if (
    existingIssueTitlesFile === undefined ||
    surveyIssuesOutFile === undefined
  ) {
    throw new Error(
      "--existing-issue-titles と --survey-issues-out は両方を渡す（pnpm sync --existing-issue-titles <既存の issue の題の JSON> --survey-issues-out <書き出し先>）",
    );
  }

  return {
    surveyIssue: { existingIssueTitlesFile, surveyIssuesOutFile },
    reportOutFile,
    backfill,
  };
}

/**
 * 既存の issue の題の一覧のファイルの形。
 * `gh issue list --json title --jq '[.[].title]'` の出力に当たる。
 */
const issueTitlesSchema = z.array(z.string());

/**
 * 既存の issue の題の一覧をファイル（`file`）から読む。
 * 文字列の配列でなければ、ファイルの名前を添えて throw する。
 */
function readIssueTitles(file: string): string[] {
  const parsed = issueTitlesSchema.safeParse(readJsonFile(file));

  if (!parsed.success) {
    throw new Error(
      `issue の題の一覧が文字列の配列でない: ${file}\n${z.prettifyError(parsed.error)}`,
    );
  }

  return parsed.data;
}

/**
 * 割当の結果（`assignments`）からシリーズが無い season を求め、シーズン調査の issue がまだ無い season の題と本文を、書き出し先（`options.surveyIssuesOutFile`）へ書く。
 * 起票する season が無ければ空配列を書き、ワークフローが件数を読めるようにする。
 */
function writeSurveyIssues(
  assignments: readonly Assignment[],
  options: SurveyIssueOptions,
): void {
  const issueTitles = readIssueTitles(options.existingIssueTitlesFile);
  const uncreated = listUncreatedSeasons(assignments);
  const issues = listUnreportedSeasons(uncreated, issueTitles).map(
    toSurveyIssue,
  );

  writeJsonFile(options.surveyIssuesOutFile, issues);
}

/**
 * 取得から書き出しまでを通す。
 */
async function main(): Promise<void> {
  const options = readSyncOptions(process.argv.slice(2));

  assertCatalogDir();

  const items = parseFeed(await fetchFeed(FEED_URL));
  const series = readSeries(SERIES_FILE);
  const corrections = parseSeasonCorrections(
    readJsonFile(SEASON_CORRECTIONS_FILE),
  );
  const previous = readPreviousEpisodes(EPISODES_FILE);

  warnDisappeared(items, previous);
  warnUnmatchedCorrections(items, corrections);

  const syncedAt = new Date().toISOString();
  const assignments: Assignment[] = items.map((item) => {
    const key = getSeasonKey(item, corrections);

    return { item, key, seriesId: getSeriesId(item, key, series) };
  });

  warnUnmatchedEpisodeGuids(assignments, series);
  warnLostAssignments(assignments, previous);
  warnReassigned(assignments, previous);
  warnFeedSeasonAssignments(assignments);
  warnSeasonMismatches(items, corrections);

  const added = assignments.filter(({ item }) => !previous.has(item.guid));

  const episodesFromFeed = assignments.map((assignment) =>
    toEpisode(assignment, previous),
  );
  const appleEpisodes = options.backfill
    ? await fetchAppleUnlinked(episodesFromFeed)
    : await fetchAppleLookup();
  const spotifyEpisodes = options.backfill
    ? await fetchSpotifyUnlinked(episodesFromFeed)
    : await fetchSpotifyLatest();
  const episodesWithApple = setAppleUrls(episodesFromFeed, appleEpisodes);
  const episodes = setSpotifyUrls(episodesWithApple, spotifyEpisodes);

  writeJsonFile(EPISODES_FILE, parseEpisodes({ syncedAt, episodes }));

  reportSummary(assignments, added);
  reportAppleSummary(episodes);
  reportSpotifySummary(episodes);

  if (options.surveyIssue !== null) {
    writeSurveyIssues(assignments, options.surveyIssue);
  }

  if (options.reportOutFile !== null) {
    fs.writeFileSync(
      options.reportOutFile,
      formatSyncReport({ assignments, previous, series }),
    );
  }
}

await main();
