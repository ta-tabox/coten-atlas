"use client";

/**
 * クラスターが現れるときに中心から広げ、消えるときに中心へ縮める動きを、feature-state へ設定するフックを置く。
 * 動きの値は `@/lib/map/layers/point-presence` が求め、毎フレームの書き換えは `@/components/map/motion/use-presence-frames` が、単独の点の動きは `@/components/map/motion/use-point-presence` が持つ。
 *
 * クラスターは入力の事物の組から作る一時の feature なので、消えたクラスターは source のデータからも消える。
 * 縮み終えるまで描くため、消えていく途中のクラスターを、描くクラスターへ足して返す。
 * 動きを減らす設定（`prefers-reduced-motion`）の端末では動かさず、描くクラスターをそのまま返す。
 */

import { type RefObject, useEffect, useRef, useState } from "react";
import type { MapRef } from "react-map-gl/maplibre";
import { usePresenceFrames } from "@/components/map/motion/use-presence-frames";
import { readReducedMotion } from "@/components/motion/reduced-motion";
import type { LocusCluster } from "@/lib/map/clusters";
import { CLUSTER_SOURCE_ID } from "@/lib/map/layers/cluster";
import {
  appearScaleAt,
  disappearScaleAt,
  getPresenceChange,
  PRESENCE_STATE,
} from "@/lib/map/layers/point-presence";
import { MOTION_TOKENS } from "@/lib/motion/tokens";

type MapInstance = ReturnType<MapRef["getMap"]>;

/** 動いているクラスター 1 つの、動きの種類と始めた時刻（`performance.now()` のミリ秒）。 */
type ClusterMotion = {
  kind: "appear" | "disappear";
  startedAt: number;
};

type UseClusterPresenceArgs = {
  mapRef: RefObject<MapRef | null>;
  /** 今の描画で描くクラスター。 */
  clusters: readonly LocusCluster[];
};

/**
 * 描画のたびにクラスターの id を前の描画と比べ、現れたクラスターを広げ、消えたクラスターを縮める動きを始める。
 * 返す配列は、`clusters` に、縮み終えていない消えたクラスターを足したものである。
 * 最初の描画と、スタイルの読み込みの前でクラスターの source が無い描画では、動きを始めない。
 */
export function useClusterPresence({
  mapRef,
  clusters,
}: UseClusterPresenceArgs): LocusCluster[] {
  const [leaving, setLeaving] = useState<LocusCluster[]>([]);
  const lastClusters = useRef<ReadonlyMap<string, LocusCluster> | null>(null);
  const { motions, startFrames } = usePresenceFrames({
    sourceId: CLUSTER_SOURCE_ID,
    paintMotion,
  });

  useEffect(() => {
    const previous = lastClusters.current;
    const current = new Map(clusters.map((cluster) => [cluster.id, cluster]));

    lastClusters.current = current;

    const map = mapRef.current?.getMap();

    if (
      previous === null ||
      map === undefined ||
      map.getSource(CLUSTER_SOURCE_ID) === undefined ||
      readReducedMotion()
    ) {
      return;
    }

    const { appearingIds, disappearingIds } = getPresenceChange(
      [...previous.keys()],
      [...current.keys()],
    );

    if (appearingIds.length === 0 && disappearingIds.length === 0) {
      return;
    }

    const startedAt = performance.now();

    for (const id of appearingIds) {
      motions.set(id, { kind: "appear", startedAt });

      // 次のフレームを待つと、現れたクラスターが本来の大きさで一度描かれるので、大きさ 0 をすぐ設定する。
      setScale(map, id, 0);
    }

    for (const id of disappearingIds) {
      motions.set(id, { kind: "disappear", startedAt });
    }

    setLeaving((leavingNow) => [
      ...leavingNow.filter(({ id }) => !current.has(id)),
      ...disappearingIds.flatMap((id) => previous.get(id) ?? []),
    ]);

    startFrames(map, {
      onDisappeared: (ids) => {
        setLeaving((leavingNow) =>
          leavingNow.filter(({ id }) => !ids.includes(id)),
        );
      },
      onSourceLost: () => {
        setLeaving([]);
      },
    });
  }, [mapRef, clusters, motions, startFrames]);

  const currentIds = new Set(clusters.map(({ id }) => id));

  return [...clusters, ...leaving.filter(({ id }) => !currentIds.has(id))];
}

/** クラスター `id` の大きさの倍率を `scale` に設定する。 */
function setScale(map: MapInstance, id: string, scale: number): void {
  map.setFeatureState(
    { source: CLUSTER_SOURCE_ID, id },
    { [PRESENCE_STATE.scale]: scale },
  );
}

/** クラスターの id と動き（`[id, motion]`）の倍率を、経過時間（`elapsedMs`）の値で feature-state へ設定し、動き終えていれば true を返す。 */
function paintMotion(
  map: MapInstance,
  [id, { kind }]: [string, ClusterMotion],
  elapsedMs: number,
): boolean {
  setScale(
    map,
    id,
    kind === "appear" ? appearScaleAt(elapsedMs) : disappearScaleAt(elapsedMs),
  );

  return elapsedMs >= MOTION_TOKENS["duration-tap"];
}
