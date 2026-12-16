"use client";

/**
 * 選択中のシリーズと era スライダーの位置を持ち、ブラウザの URL のクエリ文字列と揃えるフックを置く。
 * クエリ文字列と状態の相互の写し方は持たず、`src/lib/map/url-state.ts` が持つ。
 *
 * 選択の変化は `history.pushState` で履歴に積み、ブラウザの戻る・進むで選択を移せるようにする。
 * era の位置の変化は履歴に積まず `history.replaceState` で書き換え、スライダーを動かすたびに戻る先が増えないようにする。
 * 戻る・進むで発火する `popstate` では URL から状態を読み直し、読み直した状態を履歴へ書き戻さない。
 * URL の値を読み捨てたときは、リンクの書き手が気付けるように、読み捨てた理由を `console.warn` へ出す。
 */

import { useEffect, useRef, useState } from "react";
import { useDebouncedEffect } from "@/components/screen/use-debounced-effect";
import { getUrlState, type MapUrlRead, toUrlSearch } from "@/lib/map/url-state";
import type { EraList } from "@/lib/schema/era";
import type { SeriesList } from "@/lib/schema/series";

/** era の位置の変化を URL へ書くまで、最後の変化から待つ時間（ミリ秒）。 */
export const ERA_URL_DEBOUNCE_MS = 300;

type UseUrlStateArgs = {
  seriesList: SeriesList;
  eras: EraList;
  presentEnd: number;
  /** URL が era の位置を持たないか、読めない値を持つときに使う era の位置。 */
  fallbackEraPosition: number;
  /**
   * ブラウザの戻る・進むで URL から読み直した選択がシリーズを指すときに、そのシリーズの id を渡して呼ぶ。
   * 呼び出し側が、一覧から選んだときと同じくシートの段と地図の中心を合わせるために使う。
   */
  onHistorySelect: (seriesId: string) => void;
};

/** `useUrlState` が返す、URL と揃えた状態とその書き換え。 */
type UrlStateHandle = {
  selectedSeriesId: string | null;
  setSelectedSeriesId: (seriesId: string | null) => void;
  eraPosition: number;
  setEraPosition: (position: number) => void;
};

/**
 * いまの URL のクエリ文字列から地図の画面の状態を読み、読み捨てた値の理由と一緒に返す。
 * プリレンダ中は URL が無いので、選択なしと `fallbackEraPosition` を返す。
 */
function readLocation({
  seriesList,
  eras,
  presentEnd,
  fallbackEraPosition,
}: UseUrlStateArgs): MapUrlRead {
  const search = typeof window === "undefined" ? "" : window.location.search;

  return getUrlState({
    search,
    seriesList,
    scale: { eras, presentEnd },
    fallbackEraPosition,
  });
}

/** URL の値を読み捨てた理由の文（`warnings`）を、一文ずつ `console.warn` へ出す。 */
function warnAll(warnings: string[]): void {
  warnings.forEach((warning) => {
    console.warn(warning);
  });
}

/**
 * 選択中のシリーズの id と era スライダーの位置を、最初は URL から読んで持ち、変わるたびに URL へ書いて返す。
 * 戻る・進むで URL が変わると、選択を URL から読み直し、URL がシリーズの id を持つときは era の位置を変えずに `source.onHistorySelect` を呼ぶ。
 */
export function useUrlState(source: UseUrlStateArgs): UrlStateHandle {
  const [initialRead] = useState(() => readLocation(source));
  const [state, setState] = useState(initialRead.state);

  // 描画の関数の中で出すと、開発時の StrictMode が描画を二度走らせて同じ警告が二度出るので、マウントした後に一度だけ出す。
  useEffect(() => {
    warnAll(initialRead.warnings);
  }, [initialRead]);

  // URL に最後に揃えた選択中のシリーズの id。
  // 次に書く状態の id と違えば選択が変わったので、履歴に積む。
  const syncedSeriesId = useRef(state.seriesId);

  const { eras, presentEnd } = source;

  // 選択が変わったときは、戻る・進むで選択を移せるよう、待たずに履歴へ積む。
  useEffect(() => {
    const isSelectionChanged = state.seriesId !== syncedSeriesId.current;
    const search = toUrlSearch(state, { eras, presentEnd });

    syncedSeriesId.current = state.seriesId;

    if (isSelectionChanged && search !== window.location.search) {
      window.history.pushState(
        null,
        "",
        `${window.location.pathname}${search}${window.location.hash}`,
      );
    }
  }, [state, eras, presentEnd]);

  // era の位置の書き込みは、最後の変化から `ERA_URL_DEBOUNCE_MS` 後の 1 回にまとめる。
  // Safari は 10 秒に 100 回を超える `replaceState` で SecurityError を throw し、effect の中の throw は React が画面全体を unmount するので、スライダーを動かすたびには書けない。
  useDebouncedEffect(
    () => {
      const search = toUrlSearch(state, { eras, presentEnd });

      if (search !== window.location.search) {
        window.history.replaceState(
          null,
          "",
          `${window.location.pathname}${search}${window.location.hash}`,
        );
      }
    },
    ERA_URL_DEBOUNCE_MS,
    [state, eras, presentEnd],
  );

  // 読み直す処理は最新の `source` と era の位置を使うので、購読を張り直さずに済むよう ref で渡す。
  const sourceRef = useRef(source);
  const eraPositionRef = useRef(state.eraPosition);

  sourceRef.current = source;
  eraPositionRef.current = state.eraPosition;

  useEffect(() => {
    function readOnPopState(): void {
      const { state: next, warnings } = readLocation({
        ...sourceRef.current,
        fallbackEraPosition: eraPositionRef.current,
      });

      warnAll(warnings);

      // 読み直した選択を揃えた値にして、次の書き込みが履歴を積み増さないようにする。
      syncedSeriesId.current = next.seriesId;
      setState(next);

      if (next.seriesId !== null) {
        sourceRef.current.onHistorySelect(next.seriesId);
      }
    }

    window.addEventListener("popstate", readOnPopState);

    return () => window.removeEventListener("popstate", readOnPopState);
  }, []);

  return {
    selectedSeriesId: state.seriesId,
    setSelectedSeriesId: (seriesId) =>
      setState((current) => ({ ...current, seriesId })),
    eraPosition: state.eraPosition,
    setEraPosition: (eraPosition) =>
      setState((current) => ({ ...current, eraPosition })),
  };
}
