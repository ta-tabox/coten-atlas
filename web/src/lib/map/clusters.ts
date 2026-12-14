/**
 * 重なった代表点を、ズームごとにクラスターへまとめる関数と、クラスターを地図の source へ渡す形に直す関数を置く。
 * 候補の一覧に出すシリーズの決め方は持たず、`@/lib/map/overlap-candidates` が持つ。
 *
 * MapLibre の `cluster: true` を使わないのは、source の全点を数えるので era スライダーの窓の外の点が数に入るためである。
 * `clusterLociOf` は描く事物の id（`shownLocusIds`）だけを受け取って数える。
 */

import type { MapLocusCollection } from "@/lib/map/loci";
import { CANDIDATE_DISTANCE_PX } from "@/lib/map/overlap-candidates";

/**
 * ズーム 0 で世界全体を描く正方形の一辺（px）。
 * MapLibre のタイルの大きさ 512px と同じ。
 */
const WORLD_SIZE_AT_ZOOM_0_PX = 512;

/**
 * 重なった事物 2 件以上をまとめたクラスター 1 つ。
 * `coordinates` は経度と緯度の平均である。
 */
export type LocusCluster = {
  /**
   * クラスターを見分ける値で、まとめた事物の id をつないで作る。
   * 同じ事物の組なら、組み直しても同じ値になる。
   */
  id: string;
  coordinates: [number, number];
  locusIds: string[];
  seriesIds: string[];
};

/** 経度と緯度を、ズーム `zoom` の Web メルカトルの画面上の位置（px）へ直す。 */
function toWorldPx(
  [longitude, latitude]: readonly [number, number],
  zoom: number,
): { x: number; y: number } {
  const worldSize = WORLD_SIZE_AT_ZOOM_0_PX * 2 ** zoom;
  const sin = Math.sin((latitude * Math.PI) / 180);

  return {
    x: ((longitude + 180) / 360) * worldSize,
    y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * worldSize,
  };
}

/**
 * `loci` のうち `shownLocusIds` の事物を、ズーム `zoom` の画面上で、先に並んだ事物から中心間が `CANDIDATE_DISTANCE_PX` 以内の事物をまとめ、2 件以上のまとまりだけをクラスターにして返す。
 * `unclusteredSeriesId` のシリーズの事物は、まとめる対象から外す。
 *
 * まとめる距離を候補の判定の距離と同じにするので、クラスターを押したときの候補は、クラスターがまとめた事物のシリーズと一致する。
 */
export function clusterLociOf({
  loci,
  shownLocusIds,
  unclusteredSeriesId,
  zoom,
}: {
  loci: MapLocusCollection;
  shownLocusIds: ReadonlySet<string>;
  unclusteredSeriesId: string | null;
  zoom: number;
}): LocusCluster[] {
  const points = loci.features
    .filter(
      ({ properties }) =>
        shownLocusIds.has(properties.id) &&
        properties.seriesId !== unclusteredSeriesId,
    )
    .map((feature) => ({
      feature,
      screen: toWorldPx(feature.geometry.coordinates, zoom),
    }));
  const clustered = new Set<string>();
  const clusters: LocusCluster[] = [];

  for (const base of points) {
    if (clustered.has(base.feature.properties.id)) {
      continue;
    }

    const members = points.filter(
      ({ feature, screen }) =>
        !clustered.has(feature.properties.id) &&
        Math.hypot(screen.x - base.screen.x, screen.y - base.screen.y) <=
          CANDIDATE_DISTANCE_PX,
    );

    for (const { feature } of members) {
      clustered.add(feature.properties.id);
    }

    if (members.length < 2) {
      continue;
    }

    const mean = (pick: (coordinates: readonly number[]) => number) =>
      members.reduce(
        (sum, { feature }) => sum + pick(feature.geometry.coordinates),
        0,
      ) / members.length;

    const locusIds = members.map(({ feature }) => feature.properties.id);

    clusters.push({
      id: locusIds.join("|"),
      coordinates: [mean((c) => c[0]), mean((c) => c[1])],
      locusIds,
      seriesIds: [
        ...new Set(members.map(({ feature }) => feature.properties.seriesId)),
      ],
    });
  }

  return clusters;
}

/**
 * クラスター（`clusters`）を、地図の GeoJSON source へ渡す形に直す。
 * 各 feature の `properties` は、クラスターの id `clusterId` と、件数 `count` と、シリーズの id の JSON 配列の文字列 `seriesIds` を持つ。
 *
 * MapLibre は properties の値に string と数値しか返さないので、`seriesIds` は文字列で持ち、`parseClusterSeriesIds` で読み戻す。
 */
export function clusterCollectionOf(clusters: readonly LocusCluster[]) {
  return {
    type: "FeatureCollection" as const,
    features: clusters.map(({ id, coordinates, locusIds, seriesIds }) => ({
      type: "Feature" as const,
      geometry: { type: "Point" as const, coordinates },
      properties: {
        clusterId: id,
        count: locusIds.length,
        seriesIds: JSON.stringify(seriesIds),
      },
    })),
  };
}

/**
 * クラスターの feature の `seriesIds`（`clusterCollectionOf` が組んだ文字列）を、シリーズの id の配列へ読み戻す。
 * 文字列の配列として読めなければ空配列を返す。
 */
export function parseClusterSeriesIds(value: unknown): string[] {
  if (typeof value !== "string") {
    return [];
  }

  try {
    const parsed: unknown = JSON.parse(value);

    return Array.isArray(parsed) &&
      parsed.every((item) => typeof item === "string")
      ? parsed
      : [];
  } catch {
    return [];
  }
}
