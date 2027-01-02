"use client";

/**
 * 指しているシリーズの点かクラスターを、地図で目立たせる部品を置く。
 * 指しているシリーズは持たず、`useSeriesHighlight` から読む。
 *
 * 何も描かないが、指すシリーズが替わるたびに地図の画面全体を描き直さないよう、読むところを部品に分ける。
 */

import type { RefObject } from "react";
import type { MapRef } from "react-map-gl/maplibre";
import { usePointHighlight } from "@/components/map/motion/use-point-highlight";
import { useSeriesHighlight } from "@/components/series-highlight/use-series-highlight";
import type { LocusCluster } from "@/lib/map/clusters";
import { getHighlightTargets } from "@/lib/map/highlight-targets";
import type { LocusColor } from "@/lib/map/layers/series-circle";
import type { MapLocusCollection } from "@/lib/map/loci";

type PointHighlightProps = {
  mapRef: RefObject<MapRef | null>;
  /** 地図の source に渡している事物。 */
  loci: MapLocusCollection;
  /** クラスターに入らず、単独の点で描く事物の色。 */
  singleLocusColors: readonly LocusColor[];
  /** 描いているクラスター。 */
  clusters: readonly LocusCluster[];
};

/** 指しているシリーズの点かクラスターを目立たせ、画面には何も描かない。 */
export default function PointHighlight({
  mapRef,
  loci,
  singleLocusColors,
  clusters,
}: PointHighlightProps) {
  const { highlightedSeriesId } = useSeriesHighlight();

  usePointHighlight({
    mapRef,
    targets: getHighlightTargets({
      seriesId: highlightedSeriesId,
      loci,
      singleLocusIds: new Set(singleLocusColors.map(({ id }) => id)),
      clusters,
    }),
  });

  return null;
}
