"use client";

/**
 * 指しているシリーズの状態を一つだけ持ち、中の部品へ `useSeriesHighlight` で渡す部品を置く。
 */

import { type ReactNode, useMemo, useState } from "react";
import { SeriesHighlightContext } from "@/components/series-highlight/use-series-highlight";

type SeriesHighlightProviderProps = { children: ReactNode };

/** 離れた場所にある部品どうしが、間の部品を通さずに、指しているシリーズを共有できるようにする。 */
export default function SeriesHighlightProvider({
  children,
}: SeriesHighlightProviderProps) {
  const [highlightedSeriesId, setHighlightedSeriesId] = useState<string | null>(
    null,
  );
  const highlight = useMemo(
    () => ({ highlightedSeriesId, setHighlightedSeriesId }),
    [highlightedSeriesId],
  );

  return (
    <SeriesHighlightContext value={highlight}>
      {children}
    </SeriesHighlightContext>
  );
}
