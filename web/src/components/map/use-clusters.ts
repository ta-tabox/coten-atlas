"use client";

/**
 * 描く事物を重なった代表点のクラスターにまとめ、単独の円で描く事物の色を返すフックを置く。
 * ズームが止まるたびにクラスターを組み直す。
 * クラスターを求める計算は `@/lib/map/clusters` が持ち、クラスターの描画は `ClusterLayers` が持つ。
 *
 * ズームの途中で画面を描き直さないよう、ズームの値は `onZoomEnd` で受け取る。
 */

import { useState } from "react";
import type { ViewStateChangeEvent } from "react-map-gl/maplibre";
import { clusterLociOf } from "@/lib/map/clusters";
import { INITIAL_VIEW_STATE } from "@/lib/map/config";
import type { LocusColor } from "@/lib/map/layers/series-circle";
import type { MapLocusCollection } from "@/lib/map/loci";

type UseClustersArgs = {
  /** クラスターの元になる事物。 */
  loci: MapLocusCollection;
  /** 地図に描く事物と色で、`locusColorsOf` が返した値を渡す。 */
  locusColors: readonly LocusColor[];
  /** 選択が無ければ null。 */
  selectedSeriesId: string | null;
};

/**
 * `locusColors` の事物を、現在のズームでクラスターにまとめる。
 * `singleLocusColors` は、クラスターに入らなかった事物の色である。
 * 選択中のシリーズの事物は、クラスターにまとめず `singleLocusColors` に残す。
 */
export function useClusters({
  loci,
  locusColors,
  selectedSeriesId,
}: UseClustersArgs) {
  const [zoom, setZoom] = useState<number>(INITIAL_VIEW_STATE.zoom);

  const clusters = clusterLociOf({
    loci,
    shownLocusIds: new Set(locusColors.map(({ id }) => id)),
    unclusteredSeriesId: selectedSeriesId,
    zoom,
  });
  const clusteredLocusIds = new Set(
    clusters.flatMap(({ locusIds }) => locusIds),
  );
  const singleLocusColors = locusColors.filter(
    ({ id }) => !clusteredLocusIds.has(id),
  );

  /** ズームが止まったときに、止まった後のズームを取り込む。 */
  function updateZoom(event: ViewStateChangeEvent): void {
    setZoom(event.viewState.zoom);
  }

  return { clusters, singleLocusColors, updateZoom };
}
