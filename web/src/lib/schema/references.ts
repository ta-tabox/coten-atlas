/**
 * `catalog/` のファイルをまたぐ整合を見る。
 * ファイル単体の検査は各スキーマが持つが、参照の指す先や区間の重なりは両方のファイルを並べないと見えない。
 *
 * 検査はどれも「データは在るのに、壊れ方が画面にもエラーにも出ず気付けない」形を失敗にする。
 * - episodes → series（brokenSeriesReferences）: `seriesId` が実在するシリーズを指し、回の `season` がそのシリーズの `season` と一致すること（season の無いシリーズの回は null）。
 *   series 側の `id` は人手で変わりうるので、変えた後に同期を回し忘れると episodes 側の参照だけが古いまま残る
 * - series → loci（brokenAnchors）: `anchor` の宣言が現物と合うこと。
 *   指す先を欠いた代表点も、事物を持ってしまった位置なしも、地図には「その点が無い」としか出ない
 * - loci → series（brokenLocusSeriesReferences・lociOutsideSeriesTimeRange）: `seriesId` が実在すること、年を書いた事物がシリーズの年代に収まること。
 *   参照を外した事物は年を解決するシリーズを持たず、はみ出した年の事物はシリーズが一覧に出ない時代の地図へ現れる
 * - series → eras（seriesOutsideEraSpace）: `timeRange` が era 空間に収まること。
 *   はみ出した年はスライダーのどの位置でもカレントウィンドウに入らず、era 空間の完全に外にあるシリーズは地図に一度も現れない
 *
 * episode が `season` を持つのに `seriesId` が null の状態は見ない。
 * 同期は `series.json` にまだ無い season の回へ null を書くので、シリーズを足す前には正しく起きる状態である。
 *
 * ここは fs を触らない純関数だけを持つ。
 * 現物に適用するのは `tests/catalog.test.ts` で、対象のファイルが揃うまで各検査は skip される。
 */

import type { EpisodeCollection } from "@/lib/schema/episode";
import { ERA_END_PRESENT, type EraList, getEndYear } from "@/lib/schema/era";
import { type LocusCollection, TIME_RANGE_OF_SERIES } from "@/lib/schema/locus";
import {
  ANCHOR_UNLOCATED,
  type CatalogSeriesList,
  getSeriesEndYear,
  SERIES_END_PRESENT,
  TIME_RANGE_UNTIMED,
} from "@/lib/schema/series";

/**
 * `seriesId` の参照が壊れているエピソードを、理由の文で返す。
 * 壊れていなければ空。
 */
export function brokenSeriesReferences(
  episodes: EpisodeCollection,
  series: CatalogSeriesList,
): string[] {
  const seasonsById = new Map(
    series.map(({ id, season }) => [id, season ?? null]),
  );

  const problems: string[] = [];

  for (const episode of episodes.episodes) {
    if (episode.seriesId === null) {
      continue;
    }

    const season = seasonsById.get(episode.seriesId);

    if (season === undefined) {
      problems.push(
        `guid ${episode.guid}: seriesId ${episode.seriesId} がどのシリーズにも無い`,
      );
      continue;
    }

    if (season !== episode.season) {
      problems.push(
        `guid ${episode.guid}: seriesId ${episode.seriesId} の season（${season}）と回の season（${episode.season}）が食い違う`,
      );
    }
  }

  return problems;
}

/**
 * `anchor` の宣言が現物と合わないシリーズを、理由の文で返す。
 * 合わなければ、そのシリーズは地図に出ないか、位置なしと宣言したまま点を持つ。
 * 壊れていなければ空。
 */
export function brokenAnchors(
  series: CatalogSeriesList,
  loci: LocusCollection,
): string[] {
  const lociById = new Map(
    loci.features.map((feature) => [feature.properties.id, feature.properties]),
  );
  const locatedSeriesIds = new Set(
    loci.features.map((feature) => feature.properties.seriesId),
  );

  const problems: string[] = [];

  for (const { id, anchor } of series) {
    if (anchor === ANCHOR_UNLOCATED) {
      if (locatedSeriesIds.has(id)) {
        problems.push(
          `series ${id}: 位置なしと宣言しているのに事物を持っている`,
        );
      }

      continue;
    }

    const locus = lociById.get(anchor);

    if (locus === undefined) {
      problems.push(`series ${id}: anchor が指す事物 ${anchor} がどこにも無い`);
      continue;
    }

    if (locus.seriesId !== id) {
      problems.push(
        `series ${id}: anchor が指す事物 ${anchor} は別のシリーズ（${locus.seriesId}）の事物である`,
      );
      continue;
    }

    if (locus.timeRange !== TIME_RANGE_OF_SERIES) {
      problems.push(
        `series ${id}: 代表点 ${anchor} の timeRange に年が書かれている（代表点は ${TIME_RANGE_OF_SERIES} でなければならない）`,
      );
    }
  }

  return problems;
}

/**
 * `seriesId` がどのシリーズも指していない事物を、理由の文で返す。
 * 指す先が無い事物は、地図へ渡す形を組む `toMapLoci` が年を解決できずに throw する。
 * 壊れていなければ空。
 */
export function brokenLocusSeriesReferences(
  loci: LocusCollection,
  series: CatalogSeriesList,
): string[] {
  const seriesIds = new Set(series.map(({ id }) => id));
  const properties = loci.features.map((feature) => feature.properties);

  return properties
    .filter((locus) => !seriesIds.has(locus.seriesId))
    .map(
      (locus) =>
        `locus ${locus.id}: seriesId ${locus.seriesId} がどのシリーズにも無い`,
    );
}

/**
 * シリーズの `timeRange` からはみ出した年を書いている事物を、理由の文で返す。
 * はみ出した事物は、シリーズが一覧に出ない時代の地図へ現れる。
 * 壊れていなければ空。
 *
 * 次の事物は見ない。
 * - `timeRange` が `TIME_RANGE_OF_SERIES` の事物（定義上はみ出しようがない）
 * - `seriesId` の指す先が無い事物（比べる相手が居らず、指す先が無いことは `brokenLocusSeriesReferences` が名指す）
 * - `timeRange` が `TIME_RANGE_UNTIMED` のシリーズの事物（比べる年が無く、位置なしのシリーズが事物を持つこと自体は `brokenAnchors` が名指す）
 */
export function lociOutsideSeriesTimeRange(
  loci: LocusCollection,
  series: CatalogSeriesList,
): string[] {
  const timeRangesBySeriesId = new Map(
    series.map(({ id, timeRange }) => [id, timeRange]),
  );

  const properties = loci.features.map((feature) => feature.properties);

  const problems: string[] = [];

  for (const { id, seriesId, timeRange } of properties) {
    if (timeRange === TIME_RANGE_OF_SERIES) {
      continue;
    }

    const span = timeRangesBySeriesId.get(seriesId);

    if (span === undefined || span === TIME_RANGE_UNTIMED) {
      continue;
    }

    const isAfterSpan =
      span.end !== SERIES_END_PRESENT && timeRange.end > span.end;

    if (timeRange.start < span.start || isAfterSpan) {
      problems.push(
        `locus ${id}: timeRange（${timeRange.start}..${timeRange.end}）がシリーズ ${seriesId} の timeRange（${span.start}..${span.end}）からはみ出している`,
      );
    }
  }

  return problems;
}

/**
 * `timeRange` が era 空間からはみ出しているシリーズを、はみ出した側ごとに理由の文で返す。
 * 直すのは `timeRange` の年か、`eras.json` の刻みのどちらかである。
 * 壊れていなければ空。
 *
 * era 空間の年は、先頭 era の `start` から末尾 era の右端までで、両端を含む。
 * `positionToYear` は位置 1 で右端の年を返すので、era の `end` を含まない区間の規則をここへ持ち込まない。
 */
export function seriesOutsideEraSpace({
  series,
  eras,
  presentEnd,
}: {
  series: CatalogSeriesList;
  eras: EraList;
  presentEnd: number;
}): string[] {
  const spaceStart = eras[0].start;
  const lastEra = eras[eras.length - 1];
  const spaceEnd = getEndYear(lastEra, presentEnd);
  const spaceEndSource =
    lastEra.end === ERA_END_PRESENT
      ? `最後の era の end が ${ERA_END_PRESENT} なので presentEnd`
      : "最後の era の end";

  const problems: string[] = [];

  for (const { id, timeRange } of series) {
    if (timeRange === TIME_RANGE_UNTIMED) {
      continue;
    }

    if (timeRange.start < spaceStart) {
      problems.push(
        `series ${id}: timeRange の start（${timeRange.start}）が era 空間の始まり（最初の era の start、${spaceStart}）より前へはみ出している`,
      );
    }

    if (getSeriesEndYear(timeRange, presentEnd) > spaceEnd) {
      problems.push(
        `series ${id}: timeRange の end（${timeRange.end}）が era 空間の終わり（${spaceEndSource}、${spaceEnd}）より後ろへはみ出している`,
      );
    }
  }

  return problems;
}
