"use client";

/**
 * 描く事物を重なった代表点のクラスターにまとめ、単独の円で描く事物の色を返すフックを置く。
 * ズームが止まるたびにクラスターを組み直す。
 * クラスターを求める計算は `@/lib/map/clusters` が持ち、クラスターの描画は `ClusterLayers`、現れる・消える動きは `@/components/map/motion/use-cluster-presence` が持つ。
 *
 * ズームの途中で画面を描き直さないよう、ズームの値は `onZoomEnd` で受け取る。
 */

import { type RefObject, useState } from "react";
import type { MapRef, ViewStateChangeEvent } from "react-map-gl/maplibre";
import { useClusterPresence } from "@/components/map/motion/use-cluster-presence";
import { getClusterLoci } from "@/lib/map/clusters";
import type { LocusColor } from "@/lib/map/layers/series-circle";
import type { MapLocusCollection } from "@/lib/map/loci";

type UseClustersArgs = {
  mapRef: RefObject<MapRef | null>;
  /** クラスターの元になる事物。 */
  loci: MapLocusCollection;
  /** 地図に描く事物と色で、`getLocusColors` が返した値を渡す。 */
  locusColors: readonly LocusColor[];
  /** 選択が無ければ null。 */
  selectedSeriesId: string | null;
  /**
   * 地図を最初に描くときのズーム。
   * 静的な書き出しの HTML から画面の幅が決まるまでの間に変わりうる。
   */
  initialZoom: number;
};

/**
 * `locusColors` の事物を、現在のズームでクラスターにまとめる。
 * `singleLocusColors` は、クラスターに入らなかった事物の色である。
 * 選択中のシリーズの事物は、クラスターにまとめず `singleLocusColors` に残す。
 * `clusters` は描くクラスターで、縮み終えていない消えたクラスターを含む。
 */
export function useClusters({
  mapRef,
  loci,
  locusColors,
  selectedSeriesId,
  initialZoom,
}: UseClustersArgs) {
  // ズームが一度も止まっていない間は null。
  const [settledZoom, setSettledZoom] = useState<number | null>(null);

  const currentClusters = getClusterLoci({
    loci,
    shownLocusIds: new Set(locusColors.map(({ id }) => id)),
    unclusteredSeriesId: selectedSeriesId,
    zoom: settledZoom ?? initialZoom,
  });
  const clusters = useClusterPresence({ mapRef, clusters: currentClusters });
  const clusteredLocusIds = new Set(
    currentClusters.flatMap(({ locusIds }) => locusIds),
  );
  const singleLocusColors = locusColors.filter(
    ({ id }) => !clusteredLocusIds.has(id),
  );

  /** ズームが止まったときに、止まった後のズームを取り込む。 */
  function updateZoom(event: ViewStateChangeEvent): void {
    setSettledZoom(event.viewState.zoom);
  }

  return { clusters, singleLocusColors, updateZoom };
}
