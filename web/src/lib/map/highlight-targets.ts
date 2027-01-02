/**
 * シリーズの id から、地図でそのシリーズを描いている点かクラスターを求める関数を置く。
 * 目立たせる動きは持たず、`@/components/map/motion/use-point-highlight` が持つ。
 */

import type { LocusCluster } from "@/lib/map/clusters";
import { CLUSTER_SOURCE_ID } from "@/lib/map/layers/cluster";
import { SERIES_SOURCE_ID } from "@/lib/map/layers/shared";
import type { MapLocusCollection } from "@/lib/map/loci";

/** 目立たせる点かクラスター 1 つを、地図の feature-state で指すための source と feature の id。 */
export type HighlightTarget = {
  source: typeof SERIES_SOURCE_ID | typeof CLUSTER_SOURCE_ID;
  id: string;
};

/**
 * `seriesId` のシリーズの事物のうち、単独の点で描く事物（`singleLocusIds`）はその点を、クラスターに入った事物はそのクラスターを返す。
 * 同じクラスターに入った事物は 1 つにまとめ、地図に描いていない事物は含めない。
 * `seriesId` が null なら空配列を返す。
 */
export function getHighlightTargets({
  seriesId,
  loci,
  singleLocusIds,
  clusters,
}: {
  seriesId: string | null;
  loci: MapLocusCollection;
  singleLocusIds: ReadonlySet<string>;
  clusters: readonly LocusCluster[];
}): HighlightTarget[] {
  const locusIds = loci.features
    .filter(({ properties }) => properties.seriesId === seriesId)
    .map(({ properties }) => properties.id);

  // `clusters` は、いまのクラスターの後ろに、縮んで消えていく途中のクラスターも並べる。
  // 単独の点になった事物を先に除き、並びの先頭から探せば、消えていくクラスターを選ばない。
  const clusterIds = new Set(
    locusIds
      .filter((id) => !singleLocusIds.has(id))
      .flatMap(
        (id) =>
          clusters.find((cluster) => cluster.locusIds.includes(id))?.id ?? [],
      ),
  );

  return [
    ...locusIds
      .filter((id) => singleLocusIds.has(id))
      .map((id) => ({ source: SERIES_SOURCE_ID, id }) as const),
    ...[...clusterIds].map(
      (id) => ({ source: CLUSTER_SOURCE_ID, id }) as const,
    ),
  ];
}
