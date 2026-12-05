"use client";

/**
 * シリーズの選択が変わったことを、地図の移動が終わってから知らせるフックを置く。
 * 知らせを受けて芯と輪を動かすのは `@/components/map/use-point-motion`、粒を飛ばすのは `@/components/map/use-selection-particles` が持つ。
 *
 * 地図のクリック・候補の一覧・シリーズの一覧のどこから選んでも、選択の動きはこのフックの知らせだけから始める。
 * 選んだ点へ地図を移す経路では移動の途中で動きが終わって見えないので、移動が終わるのを待つ。
 */

import { type RefObject, useEffect, useRef, useState } from "react";
import type { MapRef } from "react-map-gl/maplibre";
import { findAnchorLocus, type MapLocusCollection } from "@/lib/map/loci";
import type { Series } from "@/lib/schema/series";

/**
 * 地図の移動が終わった時点で確定した、選択の変化 1 回分。
 * `id` は選択が変わるたびに増やす連番で、受け手はこれが変わったら動きを最初から始める。
 */
export type SettledSelection = {
  id: number;
  /** 新しく選んだシリーズの id で、選択を外したなら null。 */
  seriesId: string | null;
  /** 直前に選んでいたシリーズの id で、選択が無かったなら null。 */
  releasedSeriesId: string | null;
  /** 新しく選んだシリーズの代表点の経度と緯度で、選択を外したか代表点が無ければ null。 */
  coordinates: [number, number] | null;
};

type UseSettledSelectionArgs = {
  mapRef: RefObject<MapRef | null>;
  loci: MapLocusCollection;
  selectedSeries: Series | null;
};

/**
 * 選択中のシリーズ（`selectedSeries`）が変わるたびに、地図が動いていれば移動が終わってから、動いていなければすぐに、選択の変化を返す。
 * 最初の描画では選択が変わっていないので null を返す。
 */
export function useSettledSelection({
  mapRef,
  loci,
  selectedSeries,
}: UseSettledSelectionArgs): SettledSelection | null {
  const [settled, setSettled] = useState<SettledSelection | null>(null);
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
    const settle = () =>
      setSettled((current) => ({
        id: (current?.id ?? 0) + 1,
        seriesId,
        releasedSeriesId,
        coordinates: anchor?.geometry.coordinates ?? null,
      }));
    const map = mapRef.current;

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

  return settled;
}
