"use client";

/**
 * #388 の見た目と動きを比べるための仮のレイヤ。
 * main へは入れない。
 *
 * クエリ `look`・`click`・`sel` で案を切り替える。
 * `look` が無ければ現状のまま描く。
 */

import { Layer, Source } from "react-map-gl/maplibre";
import SeriesCircleLayer from "@/components/map/layers/SeriesCircleLayer";
import type { CurrentWindow } from "@/lib/era/window";
import { APPEAR_RING_LAYER } from "@/lib/map/layers/point-presence";
import { selectedSeriesRingLayerIn } from "@/lib/map/layers/selected-series-ring";
import {
  type LocusColor,
  selectionCircleLayerOf,
  underlayLayerOf,
} from "@/lib/map/layers/series-circle";
import { MAP_COLORS, SERIES_SOURCE_ID } from "@/lib/map/layers/shared";
import type { MapLocusCollection } from "@/lib/map/loci";
import { CANDIDATE_DISTANCE_PX } from "@/lib/map/overlap-candidates";

const params =
  typeof window === "undefined"
    ? new URLSearchParams()
    : new URLSearchParams(window.location.search);

export const DEMO = {
  look: params.get("look"),
  click: params.get("click") ?? "list",
  sel: params.get("sel") ?? "exclude",
};

export const CLUSTER_UNDERLAY_ID = "demo-cluster-underlay";
const SELECTED_SOURCE_ID = "demo-selected";
const IS_CLUSTER = ["has", "point_count"];

const TIER_OF_COLOR: Record<string, number> = {
  [MAP_COLORS["dot-faint"]]: 0,
  [MAP_COLORS["dot-mid"]]: 1,
  [MAP_COLORS.dot]: 2,
  [MAP_COLORS.selected]: 2,
};

/** 件数の 3 段（2〜3・4〜9・10 以上）で半径を選ぶ式。 */
function byCount(small: number, mid: number, large: number) {
  return ["step", ["get", "point_count"], small, 4, mid, 10, large];
}

type Props = {
  loci: MapLocusCollection;
  currentWindow: CurrentWindow;
  selectedSeriesId: string | null;
  locusColors: readonly LocusColor[];
};

export default function ClusterDemoLayers({
  loci,
  currentWindow,
  selectedSeriesId,
  locusColors,
}: Props) {
  const tierOf = new Map(
    locusColors.map(({ id, color }) => [id, TIER_OF_COLOR[color] ?? 2]),
  );
  // era の窓の中の点だけを source に渡すので、窓の外の点はクラスターの数に入らない。
  const inWindow = loci.features
    .filter(({ properties }) => tierOf.has(properties.id))
    .map((feature) => ({
      ...feature,
      properties: { ...feature.properties, tier: tierOf.get(feature.properties.id) },
    }));
  const isSelected = (f: (typeof inWindow)[number]) =>
    f.properties.seriesId === selectedSeriesId;
  const excludesSelected = DEMO.sel === "exclude" && selectedSeriesId !== null;
  const clustered = {
    type: "FeatureCollection" as const,
    features: excludesSelected ? inWindow.filter((f) => !isSelected(f)) : inWindow,
  };
  const selectedOnly = {
    type: "FeatureCollection" as const,
    features: excludesSelected ? inWindow.filter(isSelected) : [],
  };

  const coreColor =
    DEMO.look === "tier"
      ? ["match", ["get", "maxTier"], 0, MAP_COLORS["dot-faint"], 1, MAP_COLORS["dot-mid"], MAP_COLORS.dot]
      : MAP_COLORS.dot;
  const ringsSelected = DEMO.sel === "ring" && selectedSeriesId !== null;
  const hasSelected = ["==", ["get", "hasSelected"], 1];

  const selectedLayer = selectionCircleLayerOf({
    locusColors: locusColors.filter(({ id }) =>
      selectedOnly.features.some((f) => f.properties.id === id),
    ),
    selectedSeriesId,
  });
  const selectedRing = selectedSeriesRingLayerIn({
    currentWindow,
    loci,
    selectedSeriesId,
  });

  return (
    <>
      <Source
        // clusterProperties は source を作るときにしか読まれないので、選択が変わるたびに作り直す。
        key={`${selectedSeriesId}-${DEMO.sel}`}
        id={SERIES_SOURCE_ID}
        type="geojson"
        data={clustered}
        promoteId="id"
        cluster
        clusterRadius={CANDIDATE_DISTANCE_PX}
        clusterMaxZoom={9}
        clusterProperties={{
          hasSelected: [
            "max",
            ["case", ["==", ["get", "seriesId"], selectedSeriesId ?? ""], 1, 0],
          ],
          maxTier: ["max", ["get", "tier"]],
        }}
      >
        <SeriesCircleLayer
          locusColors={locusColors}
          selectedSeriesId={selectedSeriesId}
        />
        <Layer {...APPEAR_RING_LAYER} source={SERIES_SOURCE_ID} />
        <Layer
          id={CLUSTER_UNDERLAY_ID}
          type="circle"
          source={SERIES_SOURCE_ID}
          filter={IS_CLUSTER as never}
          paint={{
            "circle-radius": byCount(14, 17, 21) as never,
            "circle-color": coreColor as never,
            "circle-opacity": 0.25,
          }}
        />
        <Layer
          id="demo-cluster-core"
          type="circle"
          source={SERIES_SOURCE_ID}
          filter={IS_CLUSTER as never}
          paint={{
            "circle-radius": byCount(8, 10, 13) as never,
            "circle-color": coreColor as never,
            "circle-stroke-color": (ringsSelected
              ? ["case", hasSelected, MAP_COLORS.selected, MAP_COLORS.paper]
              : MAP_COLORS.paper) as never,
            "circle-stroke-width": (ringsSelected
              ? ["case", hasSelected, 3, 1.5]
              : 1.5) as never,
          }}
        />
        {(DEMO.look === "count" || DEMO.look === "tier") && (
          <Layer
            id="demo-cluster-count"
            type="symbol"
            source={SERIES_SOURCE_ID}
            filter={IS_CLUSTER as never}
            layout={{
              "text-field": ["get", "point_count_abbreviated"],
              "text-font": ["Noto Sans Bold"],
              "text-size": byCount(10, 11, 12) as never,
              "text-allow-overlap": true,
              "text-ignore-placement": true,
            }}
            paint={{ "text-color": MAP_COLORS.paper }}
          />
        )}
        {DEMO.look === "badge" && (
          <>
            <Layer
              id="demo-cluster-badge"
              type="circle"
              source={SERIES_SOURCE_ID}
              filter={IS_CLUSTER as never}
              paint={{
                "circle-radius": 7,
                "circle-color": MAP_COLORS.paper,
                "circle-stroke-color": MAP_COLORS.dot,
                "circle-stroke-width": 1,
                "circle-translate": [11, -11],
              }}
            />
            <Layer
              id="demo-cluster-badge-text"
              type="symbol"
              source={SERIES_SOURCE_ID}
              filter={IS_CLUSTER as never}
              layout={{
                "text-field": ["get", "point_count_abbreviated"],
                "text-font": ["Noto Sans Bold"],
                "text-size": 9,
                "text-allow-overlap": true,
                "text-ignore-placement": true,
              }}
              paint={{ "text-color": MAP_COLORS.dot, "text-translate": [11, -11] }}
            />
          </>
        )}
      </Source>
      {/* 選択中のシリーズの点をクラスター化から外し、クラスターの上に描く。 */}
      <Source
        id={SELECTED_SOURCE_ID}
        type="geojson"
        data={selectedOnly}
        promoteId="id"
      >
        <Layer
          {...underlayLayerOf(selectedLayer)}
          id="demo-selected-underlay"
          source={SELECTED_SOURCE_ID}
        />
        <Layer
          {...selectedLayer}
          id="demo-selected-core"
          source={SELECTED_SOURCE_ID}
        />
        <Layer
          {...selectedRing}
          id="demo-selected-ring"
          source={SELECTED_SOURCE_ID}
        />
      </Source>
    </>
  );
}
