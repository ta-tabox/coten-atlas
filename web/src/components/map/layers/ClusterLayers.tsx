"use client";

/**
 * 重なった代表点のクラスターだけを、専用の source とレイヤで描く部品を置く。
 * クラスターに入らない単独の点は `SeriesCircleLayer` が描き、クラスターを求める計算は `@/lib/map/clusters` が持つ。
 */

import { Layer, Source } from "react-map-gl/maplibre";
import { type LocusCluster, toClusterCollection } from "@/lib/map/clusters";
import {
  CLUSTER_CIRCLE_LAYER,
  CLUSTER_COUNT_LAYER,
  CLUSTER_ID_PROPERTY,
  CLUSTER_SOURCE_ID,
  CLUSTER_UNDERLAY_LAYER,
} from "@/lib/map/layers/cluster";
import { LAYER_ORDER_BOUNDARIES } from "@/lib/map/layers/layer-order";

type ClusterLayersProps = {
  clusters: readonly LocusCluster[];
};

/** `clusters` を、淡い円・芯・件数の順に重ねて描く。 */
export default function ClusterLayers({ clusters }: ClusterLayersProps) {
  return (
    <Source
      id={CLUSTER_SOURCE_ID}
      type="geojson"
      data={toClusterCollection(clusters)}
      promoteId={CLUSTER_ID_PROPERTY}
    >
      <Layer
        {...CLUSTER_UNDERLAY_LAYER}
        source={CLUSTER_SOURCE_ID}
        beforeId={LAYER_ORDER_BOUNDARIES.clusterTop.id}
      />
      <Layer
        {...CLUSTER_CIRCLE_LAYER}
        source={CLUSTER_SOURCE_ID}
        beforeId={LAYER_ORDER_BOUNDARIES.clusterTop.id}
      />
      <Layer
        {...CLUSTER_COUNT_LAYER}
        source={CLUSTER_SOURCE_ID}
        beforeId={LAYER_ORDER_BOUNDARIES.clusterTop.id}
      />
    </Source>
  );
}
