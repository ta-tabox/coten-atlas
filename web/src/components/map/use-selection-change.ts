"use client";

/**
 * シリーズの選択が変わったことを、選んだ時点で知らせるフックを置く。
 * 知らせを受けて芯と輪を動かすのは `@/components/map/use-point-motion`、粒を飛ばすのは `@/components/map/use-selection-particles` が持つ。
 *
 * 地図のクリック・候補の一覧・シリーズの一覧のどこから選んでも、選択の動きはこのフックの知らせだけから始める。
 * 選んだ点へ地図を移す動きは選択の動きと別に `MapCanvas` が持ち、このフックは移動を待たない。
 */

import { useEffect, useRef, useState } from "react";
import { findAnchorLocus, type MapLocusCollection } from "@/lib/map/loci";
import type { Series } from "@/lib/schema/series";

/**
 * 選択の変化 1 回分。
 * `id` は選択が変わるたびに増やす連番で、受け手はこれが変わったら動きを最初から始める。
 */
export type SelectionChange = {
  id: number;
  /** 新しく選んだシリーズの id で、選択を外したなら null。 */
  seriesId: string | null;
  /** 直前に選んでいたシリーズの id で、選択が無かったなら null。 */
  releasedSeriesId: string | null;
  /** 新しく選んだシリーズの代表点の経度と緯度で、選択を外したか代表点が無ければ null。 */
  coordinates: [number, number] | null;
};

type UseSelectionChangeArgs = {
  loci: MapLocusCollection;
  selectedSeries: Series | null;
};

/**
 * 選択中のシリーズ（`selectedSeries`）が変わるたびに、その選択の変化を返す。
 * 最初の描画では選択が変わっていないので null を返す。
 */
export function useSelectionChange({
  loci,
  selectedSeries,
}: UseSelectionChangeArgs): SelectionChange | null {
  const [change, setChange] = useState<SelectionChange | null>(null);
  const previousSeriesId = useRef(selectedSeries?.id ?? null);

  useEffect(() => {
    const seriesId = selectedSeries?.id ?? null;
    const releasedSeriesId = previousSeriesId.current;

    previousSeriesId.current = seriesId;

    if (releasedSeriesId === seriesId) {
      return;
    }

    const anchor =
      selectedSeries === null
        ? undefined
        : findAnchorLocus(loci, selectedSeries);

    setChange((current) => ({
      id: (current?.id ?? 0) + 1,
      seriesId,
      releasedSeriesId,
      coordinates: anchor?.geometry.coordinates ?? null,
    }));
  }, [loci, selectedSeries]);

  return change;
}
