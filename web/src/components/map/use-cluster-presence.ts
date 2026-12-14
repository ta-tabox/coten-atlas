"use client";

/**
 * クラスターが現れるときに中心から広げ、消えるときに中心へ縮める動きを、feature-state へ毎フレーム設定するフックを置く。
 * 動きの値は `@/lib/map/layers/point-presence` が求め、単独の点の動きは `@/components/map/use-point-presence` が持つ。
 *
 * クラスターは入力の事物の組から作る一時の feature なので、消えたクラスターは source のデータからも消える。
 * 縮み終えるまで描くため、消えていく途中のクラスターを、描くクラスターへ足して返す。
 * 動きを減らす設定（`prefers-reduced-motion`）の端末では動かさず、描くクラスターをそのまま返す。
 */

import { type RefObject, useEffect, useRef, useState } from "react";
import type { MapRef } from "react-map-gl/maplibre";
import { readReducedMotion } from "@/components/motion/reduced-motion";
import type { LocusCluster } from "@/lib/map/clusters";
import { CLUSTER_SOURCE_ID } from "@/lib/map/layers/cluster";
import {
  appearScaleAt,
  disappearScaleAt,
  PRESENCE_STATE,
  presenceChangeOf,
} from "@/lib/map/layers/point-presence";
import { MOTION_TOKENS } from "@/lib/motion/tokens";

type MapInstance = ReturnType<MapRef["getMap"]>;

/** 動いているクラスター 1 つの、動きの種類と始めた時刻（`performance.now()` のミリ秒）。 */
type ClusterMotion = { kind: "appear" | "disappear"; startedAt: number };

/**
 * 縮み終えたクラスターの倍率 0 を、source のデータから外れるまで待ってから外すまでの時間（ミリ秒）。
 * feature-state はすぐ描画に効くが、データの変更は worker が処理して数フレーム遅れるので、先に倍率を外すと消えたクラスターが本来の大きさで一瞬描かれる。
 */
const HIDDEN_STATE_CLEAR_MS = 1000;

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
  const motions = useRef(new Map<string, ClusterMotion>());
  const frame = useRef<number | null>(null);
  const clearTimers = useRef(new Set<ReturnType<typeof setTimeout>>());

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

    const { appearingIds, disappearingIds } = presenceChangeOf(
      [...previous.keys()],
      [...current.keys()],
    );

    if (appearingIds.length === 0 && disappearingIds.length === 0) {
      return;
    }

    const startedAt = performance.now();

    for (const id of appearingIds) {
      motions.current.set(id, { kind: "appear", startedAt });

      // 次のフレームを待つと、現れたクラスターが本来の大きさで一度描かれるので、大きさ 0 をすぐ設定する。
      setScale(map, id, 0);
    }

    for (const id of disappearingIds) {
      motions.current.set(id, { kind: "disappear", startedAt });
    }

    setLeaving((leavingNow) => [
      ...leavingNow.filter(({ id }) => !current.has(id)),
      ...disappearingIds.flatMap((id) => previous.get(id) ?? []),
    ]);

    if (frame.current !== null) {
      return;
    }

    frame.current = requestAnimationFrame(function tick(now) {
      // スタイルを読み直すと source ごと feature-state が消え、`setFeatureState` は throw するので、動いているクラスターを捨てて止まる。
      if (map.getSource(CLUSTER_SOURCE_ID) === undefined) {
        motions.current.clear();
        frame.current = null;
        setLeaving([]);

        return;
      }

      const settledLeavingIds = settleMotions(map, {
        motions: motions.current,
        clearTimers: clearTimers.current,
        now,
      });

      if (settledLeavingIds.length > 0) {
        setLeaving((leavingNow) =>
          leavingNow.filter(({ id }) => !settledLeavingIds.includes(id)),
        );
      }

      frame.current =
        motions.current.size > 0 ? requestAnimationFrame(tick) : null;
    });
  }, [mapRef, clusters]);

  // 地図を外すときは動きと待ちを止める。
  // 開発時の Fast Refresh は外さずに片付けと再実行を挟むので、止めた後は次の入れ替わりで繰り返しを始め直せるよう `frame` を空にする。
  useEffect(
    () => () => {
      if (frame.current !== null) {
        cancelAnimationFrame(frame.current);
        frame.current = null;
      }

      for (const timer of clearTimers.current) {
        clearTimeout(timer);
      }

      clearTimers.current.clear();
    },
    [],
  );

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

/**
 * 動いているクラスター（`motions`）の倍率を、時刻 `now` の経過時間の値へ設定し、動き終えたクラスターを `motions` から外す。
 * 縮み終えたクラスターの id を返す。
 * 現れ終えたクラスターの倍率はすぐ外し、縮み終えたクラスターの倍率 0 は `HIDDEN_STATE_CLEAR_MS` 後に、その間に動き始めていなければ外す。
 * 倍率 0 を外すタイマーは `clearTimers` に足し、地図を外すときに呼ぶ側が取り消す。
 */
function settleMotions(
  map: MapInstance,
  {
    motions,
    clearTimers,
    now,
  }: {
    motions: Map<string, ClusterMotion>;
    clearTimers: Set<ReturnType<typeof setTimeout>>;
    now: number;
  },
): string[] {
  const settledLeavingIds: string[] = [];

  for (const [id, { kind, startedAt }] of motions) {
    const elapsedMs = now - startedAt;

    setScale(
      map,
      id,
      kind === "appear"
        ? appearScaleAt(elapsedMs)
        : disappearScaleAt(elapsedMs),
    );

    if (elapsedMs < MOTION_TOKENS["duration-tap"]) {
      continue;
    }

    motions.delete(id);

    if (kind === "appear") {
      map.removeFeatureState({ source: CLUSTER_SOURCE_ID, id });

      continue;
    }

    settledLeavingIds.push(id);

    const timer = setTimeout(() => {
      clearTimers.delete(timer);

      if (!motions.has(id) && map.getSource(CLUSTER_SOURCE_ID) !== undefined) {
        map.removeFeatureState({ source: CLUSTER_SOURCE_ID, id });
      }
    }, HIDDEN_STATE_CLEAR_MS);

    clearTimers.add(timer);
  }

  return settledLeavingIds;
}
