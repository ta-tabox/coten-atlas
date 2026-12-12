"use client";

/**
 * 重なった代表点のクラスターを、二重円と件数の文字で描く部品を置く。
 * クラスターを求める計算は持たず、`@/lib/map/clusters` が持つ。
 * 単独の点の円は持たず、`SeriesCircleLayer` が持つ。
 */

import { Layer, Source } from "react-map-gl/maplibre";
import { clusterCollectionOf, type LocusCluster } from "@/lib/map/clusters";
import {
  CLUSTER_CIRCLE_LAYER,
  CLUSTER_COUNT_LAYER,
  CLUSTER_SOURCE_ID,
  CLUSTER_UNDERLAY_LAYER,
} from "@/lib/map/layers/cluster";

type ClusterLayersProps = {
  clusters: readonly LocusCluster[];
};

/** `clusters` を、淡い円・芯・件数の順に重ねて描く。 */
export default function ClusterLayers({ clusters }: ClusterLayersProps) {
  return (
    <Source
      id={CLUSTER_SOURCE_ID}
      type="geojson"
      data={clusterCollectionOf(clusters)}
    >
      <Layer {...CLUSTER_UNDERLAY_LAYER} source={CLUSTER_SOURCE_ID} />
      <Layer {...CLUSTER_CIRCLE_LAYER} source={CLUSTER_SOURCE_ID} />
      <Layer {...CLUSTER_COUNT_LAYER} source={CLUSTER_SOURCE_ID} />
    </Source>
  );
}
