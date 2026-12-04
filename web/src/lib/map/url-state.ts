/**
 * 地図の画面の状態（選択中のシリーズと era スライダーの位置）と、URL のクエリ文字列を相互に写す純関数を置く。
 * `history` と `location` の読み書きは持たず、`src/components/map/MapCanvas.tsx` が持つ。
 *
 * 配信は static export でサーバがパスを解釈できないので、状態はクエリ文字列に置く。
 * era の位置は年で書き、`catalog/eras.json` の区間を足し引きしても、同じリンクが同じ年を指すようにする。
 * 選択中は era の窓が選択中のシリーズの期間に固定されるので、シリーズの id を書くときは era の年を書かず、読むときも読まない。
 */

import {
  type EraSpacePosition,
  positionToYear,
  yearToPosition,
} from "@/lib/era/scale";
import { ERA_END_PRESENT } from "@/lib/schema/era";
import type { SeriesList } from "@/lib/schema/series";

/** 地図の画面の状態を持つクエリのキー（`series` は選択中のシリーズの id、`year` は era スライダーの位置の年）。 */
const QUERY_KEYS = { series: "series", year: "year" } as const;

/** URL に持つ地図の画面の状態。 */
export type MapUrlState = {
  seriesId: string | null;
  eraPosition: number;
};

/** era の位置と年を写すのに要る、era の列と終わっていない era の右端の年。 */
type EraScale = Omit<EraSpacePosition, "position">;

/**
 * `state` をクエリ文字列（先頭の `?` を含む）にして返す。
 * `state.seriesId` が null でなければシリーズの id だけを書き、null なら era の位置を年に丸めて書く。
 */
export function toUrlSearch(state: MapUrlState, scale: EraScale): string {
  const params = new URLSearchParams();

  if (state.seriesId === null) {
    const year = positionToYear({ position: state.eraPosition, ...scale });

    params.set(QUERY_KEYS.year, String(year));
  } else {
    params.set(QUERY_KEYS.series, state.seriesId);
  }

  return `?${params.toString()}`;
}

/**
 * クエリ文字列 `search` から地図の画面の状態を読んで返す。
 * シリーズの id が `seriesList` に無ければ、選択なし（null）にする。
 * era の年が無い・整数でない・`scale.eras` の範囲の外のときと、シリーズの id を読めたときは、era の位置を `fallbackEraPosition` にする。
 */
export function urlStateOf({
  search,
  seriesList,
  scale,
  fallbackEraPosition,
}: {
  search: string;
  seriesList: SeriesList;
  scale: EraScale;
  fallbackEraPosition: number;
}): MapUrlState {
  const params = new URLSearchParams(search);
  const seriesParam = params.get(QUERY_KEYS.series);
  const seriesId =
    seriesList.find((series) => series.id === seriesParam)?.id ?? null;

  if (seriesId !== null) {
    return { seriesId, eraPosition: fallbackEraPosition };
  }

  const yearParam = params.get(QUERY_KEYS.year) ?? "";

  // `Number` は空文字と空白だけの文字列を 0 にするので、符号と数字だけの文字列に限ってから数にする。
  if (!/^-?\d+$/.test(yearParam)) {
    return { seriesId: null, eraPosition: fallbackEraPosition };
  }

  const year = Number(yearParam);

  if (!isWithinEras(year, scale)) {
    return { seriesId: null, eraPosition: fallbackEraPosition };
  }

  return { seriesId: null, eraPosition: yearToPosition({ year, ...scale }) };
}

/** `year` が `scale.eras` の最初の era の左端から最後の era の右端まで（両端を含む）に入るかを返す。 */
function isWithinEras(year: number, { eras, presentEnd }: EraScale): boolean {
  const last = eras[eras.length - 1];
  const end = last.end === ERA_END_PRESENT ? presentEnd : last.end;

  return eras[0].start <= year && year <= end;
}
