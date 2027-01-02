"use client";

/**
 * 点とクラスターが現れる・消える動きを、`requestAnimationFrame` の繰り返しで feature-state へ設定し、動き終えたら feature-state を外すフックを置く。
 * どの事物をいつ動かし始めるかと、1 件の動きが設定する値は持たず、`@/components/map/motion/use-point-presence` と `@/components/map/motion/use-cluster-presence` が持つ。
 *
 * 始めた時刻の違う動きを一つのフレームの繰り返しでまとめて書き換え、動いているものが無くなったら止まる。
 */

import { useCallback, useEffect, useRef } from "react";
import type { MapRef } from "react-map-gl/maplibre";
import type { CLUSTER_SOURCE_ID } from "@/lib/map/layers/cluster";
import {
  HIDDEN_STATE_CLEAR_MS,
  PRESENCE_STATE,
} from "@/lib/map/layers/point-presence";
import type { SERIES_SOURCE_ID } from "@/lib/map/layers/shared";

type MapInstance = ReturnType<MapRef["getMap"]>;

/** 動いている事物かクラスター 1 つの、動きの種類と始めた時刻（`performance.now()` のミリ秒）。 */
export type PresenceMotionBase = {
  kind: "appear" | "disappear";
  startedAt: number;
};

type UsePresenceFramesArgs<M extends PresenceMotionBase> = {
  sourceId: typeof SERIES_SOURCE_ID | typeof CLUSTER_SOURCE_ID;
  /** 事物の id と動き（`[id, motion]`）を、経過時間（`elapsedMs`）の値で feature-state へ設定し、動き終えていれば true を返す関数。 */
  paintMotion: (
    map: MapInstance,
    entry: [string, M],
    elapsedMs: number,
  ) => boolean;
};

type PresenceFrameCallbacks = {
  /** 縮み終えた事物があったフレームで、その id を渡して呼ぶ。 */
  onDisappeared: (ids: readonly string[]) => void;
  /** source が無くなって動いている事物を取り除いたときに呼ぶ。 */
  onSourceLost?: () => void;
};

/**
 * 動いている事物の `Map`（`motions`）と、フレームの繰り返しを始める関数（`startFrames`）を返す。
 * 呼ぶ側は `motions` へ動きを足してから `startFrames` を呼び、繰り返しが既に動いているか `motions` が空なら `startFrames` は繰り返しを始めない。
 * 繰り返しは、最後に `startFrames` へ渡した `callbacks` を呼ぶ。
 * 現れ終えた事物の feature-state はすぐ外し、消え終えた事物の倍率 0 は `HIDDEN_STATE_CLEAR_MS` 後に、その間に動き始めていなければ外す。
 */
export function usePresenceFrames<M extends PresenceMotionBase>({
  sourceId,
  paintMotion,
}: UsePresenceFramesArgs<M>): {
  motions: Map<string, M>;
  startFrames: (map: MapInstance, callbacks: PresenceFrameCallbacks) => void;
} {
  const motions = useRef(new Map<string, M>()).current;
  const frame = useRef<number | null>(null);
  const clearTimers = useRef(new Set<ReturnType<typeof setTimeout>>());
  // 繰り返しの途中で呼ぶ側の値（選択中のシリーズなど）が変わっても新しい値で後片付けするよう、最初でなく最後に渡された callbacks を呼ぶ。
  const latestCallbacks = useRef<PresenceFrameCallbacks | null>(null);

  // 呼ぶ側の effect の依存に入れても描画のたびに effect を走らせないよう、`startFrames` を描画をまたいで同じ関数に保つ。
  const startFrames = useCallback(
    (map: MapInstance, callbacks: PresenceFrameCallbacks): void => {
      latestCallbacks.current = callbacks;

      if (motions.size === 0 || frame.current !== null) {
        return;
      }

      frame.current = requestAnimationFrame(function tick(now) {
        // スタイルを読み直すと source ごと feature-state が消え、`setFeatureState` は throw するので、動いている事物を取り除いて止まる。
        if (map.getSource(sourceId) === undefined) {
          motions.clear();
          frame.current = null;
          latestCallbacks.current?.onSourceLost?.();

          return;
        }

        const finished = [...motions].filter((entry) =>
          paintMotion(map, entry, now - entry[1].startedAt),
        );
        const disappearedIds = settleFinished(
          map,
          { sourceId, motions, clearTimers: clearTimers.current },
          finished,
        );

        if (disappearedIds.length > 0) {
          latestCallbacks.current?.onDisappeared(disappearedIds);
        }

        frame.current = motions.size > 0 ? requestAnimationFrame(tick) : null;
      });
    },
    [motions, sourceId, paintMotion],
  );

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

  return { motions, startFrames };
}

/**
 * 事物かクラスター（`target`）の feature-state のうち、現れる・消える動きの値だけを外す。
 * 名前を渡さずに外すと、目立たせる動き（`@/components/map/motion/use-point-highlight`）の倍率も消える。
 */
function clearPresenceState(
  map: MapInstance,
  target: { source: string; id: string },
): void {
  for (const name of Object.values(PRESENCE_STATE)) {
    map.removeFeatureState(target, name);
  }
}

/**
 * 動き終えた事物（`finished`）を動いている事物（`motions`）から外し、消え終えた事物の id を返す。
 * 倍率 0 を外すタイマーは `clearTimers` に足し、地図を外すときにフックの片付けが取り消す。
 */
function settleFinished<M extends PresenceMotionBase>(
  map: MapInstance,
  {
    sourceId,
    motions,
    clearTimers,
  }: {
    sourceId: string;
    motions: Map<string, M>;
    clearTimers: Set<ReturnType<typeof setTimeout>>;
  },
  finished: readonly [string, M][],
): string[] {
  const disappearedIds: string[] = [];

  for (const [id, { kind }] of finished) {
    motions.delete(id);

    if (kind === "appear") {
      clearPresenceState(map, { source: sourceId, id });

      continue;
    }

    disappearedIds.push(id);

    const timer = setTimeout(() => {
      clearTimers.delete(timer);

      if (!motions.has(id) && map.getSource(sourceId) !== undefined) {
        clearPresenceState(map, { source: sourceId, id });
      }
    }, HIDDEN_STATE_CLEAR_MS);

    clearTimers.add(timer);
  }

  return disappearedIds;
}
