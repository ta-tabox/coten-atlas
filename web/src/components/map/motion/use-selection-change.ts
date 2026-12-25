"use client";

/**
 * シリーズの選択が変わったことを、選んだ時点で知らせるフックを置く。
 * 知らせを受けて点を動かすのは `@/components/map/motion/use-point-motion`、粒を飛ばすのは `@/components/map/motion/SelectionParticles` が持つ。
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
  selectedSeriesId: string | null;
  previousSeriesId: string | null;
  selectedAnchorCoordinates: [number, number] | null;
  /**
   * 地図の上（点か、点を押して出る吹き出し）で選んだときの、押した点の経度。
   * 地図の外（左の一覧・関連するシリーズ・ブラウザの戻る）から選んだときは、押した点が無いので null。
   */
  pressedLongitude: number | null;
};

type UseSelectionChangeArgs = {
  loci: MapLocusCollection;
  selectedSeries: Series | null;
  pressedLongitude: number | null;
};

/**
 * 選択中のシリーズ（`selectedSeries`）が変わるたびに、その選択の変化を返す。
 * 最初の描画では選択が変わっていないので null を返す。
 */
export function useSelectionChange({
  loci,
  selectedSeries,
  pressedLongitude,
}: UseSelectionChangeArgs): SelectionChange | null {
  const [change, setChange] = useState<SelectionChange | null>(null);
  const lastSeriesId = useRef(selectedSeries?.id ?? null);

  useEffect(() => {
    const selectedSeriesId = selectedSeries?.id ?? null;
    const previousSeriesId = lastSeriesId.current;

    lastSeriesId.current = selectedSeriesId;

    if (previousSeriesId === selectedSeriesId) {
      return;
    }

    const anchor =
      selectedSeries === null ? null : findAnchorLocus(loci, selectedSeries);

    setChange((current) => ({
      id: (current?.id ?? 0) + 1,
      selectedSeriesId,
      previousSeriesId,
      selectedAnchorCoordinates: anchor?.geometry.coordinates ?? null,
      pressedLongitude,
    }));
  }, [loci, selectedSeries, pressedLongitude]);

  return change;
}
