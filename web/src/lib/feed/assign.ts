/**
 * フィードの 1 件をどのシリーズへ割り当てるかを決める純関数を置く。
 * 訂正表とシリーズ一覧の読み込みは持たず、`scripts/sync-feed.ts` が持つ。
 *
 * 割当に使う season は、訂正表・題名の先頭の `【NN-M】` の `NN`・`itunes:season` の順に、最初に決まったものを使う。
 * どの順でも season が決まらない回は、guid を `episodeGuids` に並べたシリーズへ割り当て、そのシリーズが無ければ、題名の末尾の `【COTEN RADIO <名前>編<回>】` の `<名前>` を `feedSeriesName` と照合する。
 * 題名の末尾には、`編` が無い回・前後編の回・開き `【` が欠落した回があるので、season を持つシリーズの割当には使わない。
 * どれでも決まらない回は未割当のまま残り、`getSeriesId` は機械で検出できないものを推測しない。
 * 順序の理由は `docs/adr/20261231-series-episode-guids.md` が持つ。
 *
 * 入口は `getSeasonKey` と `getSeriesId`。
 */

import type { FeedItem } from "@/lib/feed/schema";
import type {
  SeasonCorrection,
  SeasonCorrectionList,
} from "@/lib/schema/season-correction";
import type { SeriesList } from "@/lib/schema/series";

/**
 * 割当から除く番外編の回を見分ける、題名の先頭の文字列。
 *
 * `itunes:season` に番外編の通し番号（115・116・117）が入っている回があり、シリーズの season 番号と同じ空間に見える。
 * 番号では見分けが付かないので、題名のこの書き出しで除く。
 *
 * これは割当でなく除外にだけ使う。
 * 取りこぼしたときに起きるのは未割当のまま残るべき回が残らないことで、誤ったシリーズが割り当たることではない。
 */
const BONUS_TITLE_PREFIX = "【番外編＃";

/**
 * 題名の先頭の `【NN-M】` に当たる正規表現。
 * `NN` はシリーズの番号、`M` はシリーズ内の回の番号で、割当には `NN` だけを使う。
 */
const TITLE_SEASON_PATTERN = /^【([1-9]\d*)-\d+】/;

/**
 * 題名の末尾の `【COTEN RADIO <名前>編<回>】` に当たる正規表現。
 * 括弧の中の `<名前>` をシリーズ名として取り出す。
 *
 * 短い回のシリーズは `【COTEN RADIOショート <名前>編<回>】` と書くので、`COTEN RADIO` の直後から空白までの語は読み飛ばす。
 */
const TITLE_SERIES_NAME_PATTERN = /【COTEN RADIO[^ 【】]* ([^【】]+?)編\d*】$/;

/**
 * フィードの 1 件の割当に使う season と、その season をどの情報から決めたか（`source`）。
 *
 * `getSeasonKey` が作り、同期が `getSeriesId` へ渡す。
 * 並びは `getSeasonKey` が当てはめる順である。
 * season の決め方だけを表すので、guid と題名の末尾のシリーズ名は持たず、`getSeriesId` が回から取り出す。
 */
export type SeasonKey =
  /** 番外編の回で、どのシリーズにも割り当てない。 */
  | { source: "bonus"; season: null }
  /**
   * 訂正表に行が在る回で、season は行に書いた値。
   * null は、どのシリーズにも割り当てないと人間が決めた回を表す。
   */
  | { source: "correction"; season: number | null }
  /** 題名が `【NN-M】` で始まる回で、season は `NN`。 */
  | { source: "title"; season: number }
  /**
   * 題名から番号を読めず、`itunes:season` の値を使う回。
   * 番号の誤りを題名と比べて見つけられないので、同期が警告に出す。
   */
  | { source: "feed"; season: number }
  /** 題名にも `itunes:season` にも番号が無い回で、`getSeriesId` が guid と題名の末尾のシリーズ名で照合する。 */
  | { source: "none"; season: null };

/**
 * フィードの 1 件 `item` の割当に使う season を、訂正表 `corrections`・題名の先頭の `【NN-M】`・`itunes:season` の順に決めて返す。
 *
 * 番外編はどの順より先に除くので、訂正表に行を書いても season は決まらない。
 */
export function getSeasonKey(
  item: FeedItem,
  corrections: SeasonCorrectionList,
): SeasonKey {
  if (isBonusEpisode(item)) {
    return { source: "bonus", season: null };
  }

  const correction = findCorrection(corrections, item.guid);

  if (correction !== null) {
    return { source: "correction", season: correction.season };
  }

  const titleSeason = getTitleSeason(item.title);

  if (titleSeason !== null) {
    return { source: "title", season: titleSeason };
  }

  if (item.season !== null) {
    return { source: "feed", season: item.season };
  }

  return { source: "none", season: null };
}

/**
 * フィードの 1 件 `item` を割り当てるシリーズを `series` から探し、その id を返す。
 * season で照合するか、guid と題名の末尾のシリーズ名で照合するかを、`getSeasonKey` の結果（`key`）で選ぶ。
 * 割り当てない回と、一致するシリーズが無い回は null で、呼ぶ側が未割当として扱う。
 */
export function getSeriesId(
  item: FeedItem,
  key: SeasonKey,
  series: SeriesList,
): string | null {
  switch (key.source) {
    case "bonus":
      return null;
    case "correction":
      return key.season === null
        ? null
        : getSeriesIdBySeason(key.season, series);
    case "title":
    case "feed":
      return getSeriesIdBySeason(key.season, series);
    case "none":
      return (
        getSeriesIdByGuid(item.guid, series) ??
        getSeriesIdByTitleSeriesName(item.title, series)
      );
  }
}

/**
 * 題名（`title`）の末尾の `【COTEN RADIO <名前>編<回>】` から `<名前>` を返す。
 * 題名がその形で終わらなければ null。
 */
export function getTitleSeriesName(title: string): string | null {
  return TITLE_SERIES_NAME_PATTERN.exec(title)?.[1] ?? null;
}

/**
 * 題名の先頭の `【NN-M】` の `NN` と `itunes:season` が食い違い、訂正表 `corrections` に行が無い回を `items` から返す。
 * 無ければ空配列。
 *
 * 食い違う回は題名の `NN` で割り当たるが、題名とフィードのどちらが誤っているかは人間にしか決められない。
 */
export function listUncorrectedSeasonMismatches(
  items: readonly FeedItem[],
  corrections: SeasonCorrectionList,
): FeedItem[] {
  return items.filter((item) => {
    const titleSeason = getTitleSeason(item.title);

    return (
      titleSeason !== null &&
      item.season !== null &&
      titleSeason !== item.season &&
      findCorrection(corrections, item.guid) === null
    );
  });
}

/**
 * `series` から `season` が一致するシリーズを探し、その id を返す。
 * 一致するシリーズが無ければ null。
 */
function getSeriesIdBySeason(
  season: number,
  series: SeriesList,
): string | null {
  return series.find((entry) => entry.season === season)?.id ?? null;
}

/**
 * `series` から `episodeGuids` に `guid` を持つシリーズを探し、その id を返す。
 * 持つシリーズが無ければ null。
 */
function getSeriesIdByGuid(guid: string, series: SeriesList): string | null {
  return series.find((entry) => entry.episodeGuids?.includes(guid))?.id ?? null;
}

/**
 * 題名 `title` の末尾のシリーズ名と `feedSeriesName` が一致するシリーズを `series` から探し、その id を返す。
 * 題名の末尾からシリーズ名を取り出せないか、一致するシリーズが無ければ null。
 */
function getSeriesIdByTitleSeriesName(
  title: string,
  series: SeriesList,
): string | null {
  const name = getTitleSeriesName(title);

  if (name === null) {
    return null;
  }

  return series.find((entry) => entry.feedSeriesName === name)?.id ?? null;
}

/**
 * フィードの 1 件 `item` の題名が `BONUS_TITLE_PREFIX` で始まる番外編の回なら true を返す。
 */
function isBonusEpisode(item: FeedItem): boolean {
  return item.title.startsWith(BONUS_TITLE_PREFIX);
}

/**
 * 訂正表 `corrections` から、`guid` が一致する最初の行を探して返す。
 * 行が無ければ null。
 *
 * 行の `season` も null を取りうるので、戻り値の null は行が無いことで、`season` が null の行は割り当てないと訂正した回である。
 */
function findCorrection(
  corrections: SeasonCorrectionList,
  guid: string,
): SeasonCorrection | null {
  return corrections.find((correction) => correction.guid === guid) ?? null;
}

/**
 * 題名 `title` の先頭の `【NN-M】` から `NN` を返す。
 * `title` が `【NN-M】` で始まらなければ null。
 */
function getTitleSeason(title: string): number | null {
  const match = TITLE_SEASON_PATTERN.exec(title);

  if (match === null) {
    return null;
  }

  return Number(match[1]);
}
