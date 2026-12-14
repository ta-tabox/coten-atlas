"use client";

/**
 * 地図に描く点が入れ替わったときに、新しく描く点を広げて現し、描かなくなる点を縮めて消すフックを置く。
 * 例: era スライダーを動かして点 A がウィンドウに入り点 B が出ると、A は大きさ 0 から本来の大きさへ広がり、B は本来の大きさから 0 へ縮んでから地図から消える。
 * 大きさの値を経過時間から求めるのは持たず、`@/lib/map/layers/point-presence` が持つ。
 *
 * 点の大きさは MapLibre の feature-state に事物ごとの倍率として設定し、`requestAnimationFrame` で毎フレーム書き換える。
 * 始めた時刻の違う点の動きを一つのフレームの繰り返しでまとめて書き換えるので、描くたびに止めて始め直す `@/components/map/use-point-motion` の繰り返しの形は使わない。
 * 描かなくなった点はレイヤの `filter` から外れるので、縮み終えるまでは `filter` と色に足して描き続ける。
 * シリーズの選択が変わって現れた点は広がるだけにし、era スライダーやタグの絞り込みで現れた点には、点から外へ薄れる輪も出す。
 * 動きを減らす設定（`prefers-reduced-motion`）の端末では動かさず、レイヤの定義どおりに描く。
 */

import { type RefObject, useEffect, useRef } from "react";
import type { MapRef } from "react-map-gl/maplibre";
import { readReducedMotion } from "@/components/motion/reduced-motion";
import {
  APPEAR_RING_MS,
  appearRingAt,
  appearScaleAt,
  disappearScaleAt,
  PRESENCE_STATE,
  presenceChangeOf,
} from "@/lib/map/layers/point-presence";
import {
  type LocusColor,
  SELECTED_ABOVE_CLUSTER_LAYER_IDS,
  selectedCircleLayersAboveClusterOf,
  unselectedCircleLayerOf,
} from "@/lib/map/layers/series-circle";
import {
  SERIES_CIRCLE_LAYER,
  SERIES_SOURCE_ID,
  SERIES_UNDERLAY_LAYER,
  type SeriesLayerSpecification,
} from "@/lib/map/layers/shared";
import { MOTION_TOKENS } from "@/lib/motion/tokens";

type MapInstance = ReturnType<MapRef["getMap"]>;

/**
 * 動いている事物 1 件の、動きの種類と始めた時刻（`performance.now()` のミリ秒）。
 * 現れる点は外へ薄れる輪を出すか（`hasRing`）を、消える点は消える前の色（`color`）を持つ。
 */
type PresenceMotion =
  | { kind: "appear"; startedAt: number; hasRing: boolean }
  | { kind: "disappear"; startedAt: number; color: string };

/** 事物の id と動き（`[id, motion]`）を、経過時間（`elapsedMs`）の値で feature-state へ設定し、動き終えていれば true を返す。 */
function paintMotion(
  map: MapInstance,
  [id, motion]: [string, PresenceMotion],
  elapsedMs: number,
): boolean {
  const target = { source: SERIES_SOURCE_ID, id };

  if (motion.kind === "disappear") {
    // 現れる途中で消える事物は輪の濃さを残しているので、輪を消してから縮める。
    // 輪のレイヤは filter を持たないので、残すと芯が消えた後も輪だけが描かれる。
    map.setFeatureState(target, {
      [PRESENCE_STATE.scale]: disappearScaleAt(elapsedMs),
      [PRESENCE_STATE.ringOpacity]: 0,
    });

    return elapsedMs >= MOTION_TOKENS["duration-tap"];
  }

  const ring = motion.hasRing
    ? appearRingAt(elapsedMs)
    : { scale: 1, opacity: 0 };

  map.setFeatureState(target, {
    [PRESENCE_STATE.scale]: appearScaleAt(elapsedMs),
    [PRESENCE_STATE.ringScale]: ring.scale,
    [PRESENCE_STATE.ringOpacity]: ring.opacity,
  });

  const durationMs = motion.hasRing
    ? Math.max(MOTION_TOKENS["duration-tap"], APPEAR_RING_MS)
    : MOTION_TOKENS["duration-tap"];

  return elapsedMs >= durationMs;
}

/** 動いている事物（`motions`）のうち、消えていく途中の事物の id と色を返す。 */
function disappearingColorsOf(
  motions: ReadonlyMap<string, PresenceMotion>,
): LocusColor[] {
  return [...motions].flatMap(([id, motion]) =>
    motion.kind === "disappear" ? [{ id, color: motion.color }] : [],
  );
}

/**
 * 芯と淡い円の `filter` と色を、今の描画の事物（`currentColors`）に消えていく途中の事物（`disappearing`）を足した形で設定する。
 * 選択中のシリーズ（`selectedSeriesId`）の事物は、クラスターの上のレイヤへ設定し、元のレイヤからは除く。
 * `disappearing` が空なら、レイヤの定義どおりの `filter` と色に戻す。
 */
function paintShownLoci(
  map: MapInstance,
  {
    currentColors,
    disappearing,
    selectedSeriesId,
  }: {
    currentColors: readonly LocusColor[];
    disappearing: readonly LocusColor[];
    selectedSeriesId: string | null;
  },
): void {
  const locusColors = [...currentColors, ...disappearing];
  const unselected = unselectedCircleLayerOf({ locusColors, selectedSeriesId });
  const selected = selectedCircleLayersAboveClusterOf({
    locusColors,
    selectedSeriesId,
  });
  const layersById: [string, SeriesLayerSpecification][] = [
    [SERIES_CIRCLE_LAYER.id, unselected],
    [SERIES_UNDERLAY_LAYER.id, unselected],
    [SELECTED_ABOVE_CLUSTER_LAYER_IDS.core, selected.core],
    [SELECTED_ABOVE_CLUSTER_LAYER_IDS.underlay, selected.underlay],
  ];

  for (const [layerId, layer] of layersById) {
    if (map.getLayer(layerId) !== undefined) {
      map.setFilter(layerId, layer.filter);
      map.setPaintProperty(
        layerId,
        "circle-color",
        layer.paint?.["circle-color"],
      );
    }
  }
}

/**
 * 消え終えた点の倍率 0 を、filter から外れるまで待ってから外すまでの時間（ミリ秒）。
 * feature-state はすぐ描画に効くが、filter の変更は worker が処理して数フレーム遅れるので、先に倍率を外すと消えた点が本来の大きさで一瞬描かれる。
 */
const HIDDEN_STATE_CLEAR_MS = 1000;

/**
 * 動き終えた事物（`finished`）を動いている事物（`motions`）から外し、消え終えた事物があれば true を返す。
 * 現れ終えた事物の feature-state はすぐ外し、消え終えた事物の倍率 0 は `HIDDEN_STATE_CLEAR_MS` 後に、その間に動き始めていなければ外す。
 * 倍率 0 を外すタイマーは `clearTimers` に足し、地図を外すときに呼ぶ側が取り消す。
 */
function settleFinished(
  map: MapInstance,
  {
    motions,
    clearTimers,
  }: {
    motions: Map<string, PresenceMotion>;
    clearTimers: Set<ReturnType<typeof setTimeout>>;
  },
  finished: readonly [string, PresenceMotion][],
): boolean {
  for (const [id, { kind }] of finished) {
    motions.delete(id);

    if (kind === "appear") {
      map.removeFeatureState({ source: SERIES_SOURCE_ID, id });
    } else {
      const timer = setTimeout(() => {
        clearTimers.delete(timer);

        if (!motions.has(id) && map.getSource(SERIES_SOURCE_ID) !== undefined) {
          map.removeFeatureState({ source: SERIES_SOURCE_ID, id });
        }
      }, HIDDEN_STATE_CLEAR_MS);

      clearTimers.add(timer);
    }
  }

  return finished.some(([, { kind }]) => kind === "disappear");
}

type UsePointPresenceArgs = {
  mapRef: RefObject<MapRef | null>;
  /** 今の描画で芯と淡い円が描く事物と色で、`@/lib/map/layers/series-circle` の `locusColorsOf` が返した値を渡す。 */
  locusColors: readonly LocusColor[];
  /** 選択が無ければ null。 */
  selectedSeriesId: string | null;
};

/**
 * 描画のたびに描く事物（`locusColors`）の id を前の描画と比べ、現れた事物を中心から広げ、消えた事物を中心へ縮める動きを始める。
 * id の集合が前の描画と同じなら動きを始めず、`locusColors` の配列が描画のたびに新しくても、動きは事物の入れ替わりでだけ始まる。
 * 最初の描画と、スタイルの読み込みの前で芯のレイヤが無い描画では、動きを始めない。
 */
export function usePointPresence({
  mapRef,
  locusColors,
  selectedSeriesId,
}: UsePointPresenceArgs): void {
  const lastColors = useRef<ReadonlyMap<string, string> | null>(null);
  const lastSelectedSeriesId = useRef(selectedSeriesId);
  const motions = useRef(new Map<string, PresenceMotion>());
  const frame = useRef<number | null>(null);
  const clearTimers = useRef(new Set<ReturnType<typeof setTimeout>>());

  useEffect(() => {
    const previous = lastColors.current;
    const isSelectionChange = lastSelectedSeriesId.current !== selectedSeriesId;
    const current = new Map(locusColors.map(({ id, color }) => [id, color]));

    lastColors.current = current;
    lastSelectedSeriesId.current = selectedSeriesId;

    const map = mapRef.current?.getMap();

    if (
      previous === null ||
      map === undefined ||
      map.getLayer(SERIES_CIRCLE_LAYER.id) === undefined ||
      readReducedMotion()
    ) {
      return;
    }

    const { appearingIds, disappearingIds } = presenceChangeOf(
      [...previous.keys()],
      [...current.keys()],
    );
    const startedAt = performance.now();

    for (const id of appearingIds) {
      const motion: PresenceMotion = {
        kind: "appear",
        startedAt,
        hasRing: !isSelectionChange,
      };

      motions.current.set(id, motion);

      // 次のフレームを待つと、現れた点が本来の大きさで一度描かれるので、大きさ 0 をすぐ設定する。
      paintMotion(map, [id, motion], 0);
    }

    for (const id of disappearingIds) {
      motions.current.set(id, {
        kind: "disappear",
        startedAt,
        color: previous.get(id) ?? "",
      });
    }

    const disappearing = disappearingColorsOf(motions.current);

    // レイヤの部品は描くたびに filter と色を定義どおりに戻すので、消えていく点があれば描くたびに足し直す。
    if (disappearing.length > 0) {
      paintShownLoci(map, {
        currentColors: locusColors,
        disappearing,
        selectedSeriesId,
      });
    }

    if (motions.current.size === 0 || frame.current !== null) {
      return;
    }

    frame.current = requestAnimationFrame(function tick(now) {
      // スタイルを読み直すと source ごと feature-state が消え、`setFeatureState` は throw するので、動いている事物を捨てて止まる。
      if (map.getSource(SERIES_SOURCE_ID) === undefined) {
        motions.current.clear();
        frame.current = null;

        return;
      }

      const finished = [...motions.current].filter((entry) =>
        paintMotion(map, entry, now - entry[1].startedAt),
      );

      const isAnyDisappeared = settleFinished(
        map,
        { motions: motions.current, clearTimers: clearTimers.current },
        finished,
      );

      if (isAnyDisappeared) {
        paintShownLoci(map, {
          currentColors: [...(lastColors.current ?? [])].map(([id, color]) => ({
            id,
            color,
          })),
          disappearing: disappearingColorsOf(motions.current),
          selectedSeriesId,
        });
      }

      frame.current =
        motions.current.size > 0 ? requestAnimationFrame(tick) : null;
    });
  }, [mapRef, locusColors, selectedSeriesId]);

  // 地図を外すときは動きを止める。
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
}
