"use client";

/**
 * 画面のどこかで指しているシリーズを読み、書き換えるフックを置く。
 * 状態は `SeriesHighlightProvider` が持ち、どの操作で指したことにするかは、書き換える部品が決める。
 */

import { createContext, useContext } from "react";

export type SeriesHighlight = {
  /** 指しているシリーズの id で、どのシリーズも指していなければ null。 */
  highlightedSeriesId: string | null;
  /** 指しているシリーズを替え、null なら指すのをやめる。 */
  setHighlightedSeriesId: (seriesId: string | null) => void;
};

/** 指しているシリーズを渡す context で、`SeriesHighlightProvider` が値を入れる。 */
export const SeriesHighlightContext = createContext<SeriesHighlight>({
  highlightedSeriesId: null,
  setHighlightedSeriesId: () => {},
});

/**
 * 指しているシリーズの id と、その id を書き換える関数を返す。
 * `SeriesHighlightProvider` の外では、id は null で、関数は何もしない。
 */
export function useSeriesHighlight(): SeriesHighlight {
  return useContext(SeriesHighlightContext);
}
