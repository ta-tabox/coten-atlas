/**
 * 地図の画面の状態（選択中のシリーズと era スライダーの位置）と、URL のクエリ文字列を相互に写す純関数を置く。
 * `history` と `location` の読み書きは持たず、`src/components/screen/use-url-state.ts` が持つ。
 *
 * 配信は static export でサーバがパスを解釈できないので、状態はクエリ文字列に置く。
 * era の位置は年で書き、`catalog/eras.json` の区間を足し引きしても、同じリンクが同じ年を指すようにする。
 * 選択中は era の窓が選択中のシリーズの期間に固定されるので、シリーズの id を書くときは era の年を書かず、読むときも読まない。
 */

import {
  type EraSpacePosition,
  isYearInEraSpace,
  positionToYear,
  yearToPosition,
} from "@/lib/era/scale";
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
 * URL のクエリ文字列から読んだ地図の画面の状態と、読み捨てた値ごとの理由の文。
 * `getUrlState` が作り、`src/components/screen/use-url-state.ts` が `warnings` を `console.warn` へ出す。
 *
 * キーが無いのは正常な URL なので、`warnings` に入れるのは、値があったのに使わなかったときだけにする。
 */
export type MapUrlRead = {
  state: MapUrlState;
  warnings: string[];
};

/**
 * クエリ文字列 `search` から地図の画面の状態を読み、読み捨てた値の理由と一緒に返す。
 * シリーズの id が `seriesList` に無ければ、選択なし（null）として年を読む。
 * 年が整数でない・`scale.eras` の範囲の外のときと、シリーズの id を読めたときは、era の位置を `fallbackEraPosition` にする。
 */
export function getUrlState({
  search,
  seriesList,
  scale,
  fallbackEraPosition,
}: {
  search: string;
  seriesList: SeriesList;
  scale: EraScale;
  fallbackEraPosition: number;
}): MapUrlRead {
  const params = new URLSearchParams(search);
  const seriesParam = params.get(QUERY_KEYS.series);
  const yearParam = params.get(QUERY_KEYS.year);
  const seriesId =
    seriesList.find((series) => series.id === seriesParam)?.id ?? null;

  if (seriesId !== null) {
    const warnings =
      yearParam === null
        ? []
        : [
            `URL がシリーズの id を持つので、年 "${yearParam}" を読まず、era の窓をシリーズの期間にする`,
          ];

    return { state: { seriesId, eraPosition: fallbackEraPosition }, warnings };
  }

  const seriesWarnings =
    seriesParam === null
      ? []
      : [
          `URL のシリーズの id "${seriesParam}" は series.json に無いので、選択なしで開く`,
        ];
  const year = getEraPosition({ yearParam, scale, fallbackEraPosition });

  return {
    state: { seriesId: null, eraPosition: year.eraPosition },
    warnings: [...seriesWarnings, ...year.warnings],
  };
}

/**
 * クエリの年の値（`yearParam`）を era の位置にして、読み捨てたときの理由と一緒に返す。
 * 年が無い・整数でない・`scale.eras` の範囲の外のときは、era の位置を `fallbackEraPosition` にする。
 */
function getEraPosition({
  yearParam,
  scale,
  fallbackEraPosition,
}: {
  yearParam: string | null;
  scale: EraScale;
  fallbackEraPosition: number;
}): { eraPosition: number; warnings: string[] } {
  if (yearParam === null) {
    return { eraPosition: fallbackEraPosition, warnings: [] };
  }

  // `Number` は空文字と空白だけの文字列を 0 にするので、符号と数字だけの文字列に限ってから数にする。
  if (!/^-?\d+$/.test(yearParam)) {
    return {
      eraPosition: fallbackEraPosition,
      warnings: [`URL の年 "${yearParam}" は整数でないので、既定の位置で開く`],
    };
  }

  const year = Number(yearParam);

  if (!isYearInEraSpace({ year, ...scale })) {
    return {
      eraPosition: fallbackEraPosition,
      warnings: [`URL の年 ${year} は era の範囲の外なので、既定の位置で開く`],
    };
  }

  return { eraPosition: yearToPosition({ year, ...scale }), warnings: [] };
}
