"use client";

/**
 * シリーズの選択が変わったことを、選んだ時点と地図の移動が終わった時点の二度知らせるフックを置く。
 * 選んだ時点の知らせを受けて粒を飛ばすのは `@/components/map/use-selection-particles`、移動が終わった時点の知らせを受けて芯と輪を動かすのは `@/components/map/use-point-motion` が持つ。
 *
 * 地図のクリック・候補の一覧・シリーズの一覧のどこから選んでも、選択の動きはこのフックの知らせだけから始める。
 * 芯と輪の動きは、選んだ点へ地図を移す途中で終わって見えないので、移動が終わるのを待つ。
 */

import { type RefObject, useEffect, useRef, useState } from "react";
import type { MapRef } from "react-map-gl/maplibre";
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
  mapRef: RefObject<MapRef | null>;
  loci: MapLocusCollection;
  selectedSeries: Series | null;
};

/**
 * 選択中のシリーズ（`selectedSeries`）が変わるたびに、同じ選択の変化を `changed` へはすぐに、`settled` へは地図が動いていれば移動が終わってから入れて返す。
 * 最初の描画では選択が変わっていないので、どちらも null を返す。
 */
export function useSelectionChange({
  mapRef,
  loci,
  selectedSeries,
}: UseSelectionChangeArgs): {
  changed: SelectionChange | null;
  settled: SelectionChange | null;
} {
  const [changed, setChanged] = useState<SelectionChange | null>(null);
  const [settled, setSettled] = useState<SelectionChange | null>(null);
  const previousSeriesId = useRef(selectedSeries?.id ?? null);
  const changeCount = useRef(0);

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

    changeCount.current += 1;

    const change: SelectionChange = {
      id: changeCount.current,
      seriesId,
      releasedSeriesId,
      coordinates: anchor?.geometry.coordinates ?? null,
    };
    const settle = () => setSettled(change);
    const map = mapRef.current;

    setChanged(change);

    // 選択と同じ操作の中で呼んだ地図の移動は、この effect の時点で既に始まっている。
    if (map === null || !map.isMoving()) {
      settle();

      return;
    }

    map.once("moveend", settle);

    return () => {
      map.off("moveend", settle);
    };
  }, [mapRef, loci, selectedSeries]);

  return { changed, settled };
}
