/**
 * `catalog/` のスキーマが持つ値を、画面に表示する文字列か、題号を分けた値（題号の本文と回の番号）へ変換する。
 * 受け取るのは値だけで、取得も絞り込みもしない。
 */

import type { ApproximateYear, SeriesTimeRange } from "@/lib/schema/series";

/**
 * `year` を「前800」「550」の形式の、単位「年」を付けない文字列へ整形する。
 * 負値は紀元前なので「前」を付け、0 と正値は数字だけにする（符号の意味は `@/lib/schema/series` の `yearRangeSchema` が正）。
 */
export function formatYearWithoutUnit(year: number): string {
  return year < 0 ? `前${-year}` : `${year}`;
}

/** 主題が現在まで続く範囲の、終わりの年の代わりに書く語。 */
const PRESENT_LABEL = "現在";

/** `year` を「前800年」「550年」の形式の文字列へ整形する。 */
export function formatYear(year: number): string {
  return `${formatYearWithoutUnit(year)}年`;
}

/**
 * `range` を年 1 つだけで書くかを返す。
 * 主題が現在まで続く範囲（`isOngoing`）は、両端の年が同じでも終わりを「現在」と書くので false を返す。
 */
export function isSingleYearRange(range: SeriesTimeRange): boolean {
  return range.start === range.end && !range.isOngoing;
}

/**
 * `range` の終わりを、単位「年」を付けない文字列へ整形する。
 * 主題が現在まで続く範囲（`isOngoing`）なら「現在」を返す。
 */
export function formatRangeEndWithoutUnit(range: SeriesTimeRange): string {
  return range.isOngoing ? PRESENT_LABEL : formatYearWithoutUnit(range.end);
}

/**
 * `range` を「前800〜550」の形式の、単位「年」を付けない文字列へ整形する。
 * `start` と `end` が同じ年なら、その年 1 つだけを返す（理由は `formatTimeRange` と同じ）。
 * 主題が現在まで続く範囲（`isOngoing`）は、終わりを「現在」にする。
 */
export function formatTimeRangeWithoutUnit(range: SeriesTimeRange): string {
  if (isSingleYearRange(range)) {
    return formatYearWithoutUnit(range.start);
  }

  return `${formatYearWithoutUnit(range.start)}〜${formatRangeEndWithoutUnit(range)}`;
}

/**
 * `range` を「前800〜550年」の形式の、単位「年」を末尾に一つだけ付けた文字列へ整形する。
 * 主題が現在まで続く範囲（`isOngoing`）は、「882〜現在」の形式にする。
 */
export function formatShortTimeRange(range: SeriesTimeRange): string {
  const unit = range.isOngoing ? "" : "年";

  return `${formatTimeRangeWithoutUnit(range)}${unit}`;
}

/**
 * `range` を「前800年〜550年」の形式の文字列へ整形する。
 * `start` と `end` が同じ年なら、その年 1 つだけを返す。
 * 主題が現在まで続く範囲（`isOngoing`）は、終わりを「現在」にする。
 *
 * `timeRange` は両端を含む閉区間で、`start === end` は 1 年の出来事を表す。
 * 「前660年〜前660年」と両端を書くと、幅のある年代と区別が付かない。
 */
export function formatTimeRange(range: SeriesTimeRange): string {
  return formatApproximateTimeRange(range, []);
}

/**
 * `range` を「1162年頃〜1227年」の形式の、`approximateYears` が指す端の年に「頃」を付けた文字列へ整形する。
 * `start` と `end` が同じ年なら、どちらの端を指していても、その年 1 つに「頃」を付ける。
 */
export function formatApproximateTimeRange(
  range: SeriesTimeRange,
  approximateYears: readonly ApproximateYear[],
): string {
  const startSuffix = approximateYears.includes("start") ? "頃" : "";

  if (range.isOngoing) {
    return `${formatYear(range.start)}${startSuffix}〜${PRESENT_LABEL}`;
  }

  if (isSingleYearRange(range)) {
    const suffix = approximateYears.length > 0 ? "頃" : "";

    return `${formatYear(range.start)}${suffix}`;
  }

  const endSuffix = approximateYears.includes("end") ? "頃" : "";

  return `${formatYear(range.start)}${startSuffix}〜${formatYear(range.end)}${endSuffix}`;
}

/**
 * `tags` を「「戦争」を持つ」「「戦争」「人物」をすべて持つ」の形式の、シリーズを修飾する句へ整形する。
 * `tags` が 1 つなら「すべて」を付けない。
 */
export function formatTagCondition(tags: readonly string[]): string {
  const quoted = tags.map((tag) => `「${tag}」`).join("");

  return tags.length === 1 ? `${quoted}を持つ` : `${quoted}をすべて持つ`;
}

/**
 * `[経度, 緯度]` の座標（`coordinates`）を「経度 131.399・緯度 34.408」の形式の文字列へ整形する。
 * 値は丸めず、持っている桁のまま出す。
 */
export function formatCoordinates([longitude, latitude]: readonly [
  number,
  number,
]): string {
  return `経度 ${longitude}・緯度 ${latitude}`;
}

/** エピソードの題号の先頭の、シーズンと回の番号を囲んだ括弧（`【68-4】`）。 */
const EPISODE_NUMBER_PREFIX = /^【\d+-(\d+)】/;

/** エピソードの題号の末尾の、番組名とシリーズ名と回の番号を囲んだ括弧（`【COTEN RADIOショート フランス革命と陰謀論編4】`）。 */
const EPISODE_SERIES_SUFFIX = /【COTEN RADIO[^】]*】$/;

/**
 * エピソードの題号（`title`）から先頭の `【NN-M】` と末尾の `【COTEN RADIO …】` を外した文字列と、先頭の括弧の回の番号 `M` を返す。
 * 先頭の括弧が無い題号の `episodeNumber` は null で、括弧の無い側はそのまま残す。
 *
 * 外した括弧のシリーズ名と回の番号は、呼び手が題号とは別に示すので、題号の本文の幅を空けるために外す。
 */
export function getEpisodeTitleParts(title: string): {
  episodeNumber: number | null;
  titleWithoutBrackets: string;
} {
  const numberMatch = EPISODE_NUMBER_PREFIX.exec(title);
  const titleWithoutBrackets = title
    .replace(EPISODE_NUMBER_PREFIX, "")
    .replace(EPISODE_SERIES_SUFFIX, "");

  return {
    episodeNumber: numberMatch === null ? null : Number(numberMatch[1]),
    titleWithoutBrackets,
  };
}
