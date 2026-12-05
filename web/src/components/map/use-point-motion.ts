"use client";

/**
 * 選択が変わったときに芯の半径を縮めてから大きくする動き・外したシリーズの芯を元の半径へ戻す動きと、選択中の輪を広げながら消すのを繰り返す動きを、`requestAnimationFrame` で地図の paint へ毎フレーム設定するフックを置く。
 * 経過時間から半径と不透明度を求める計算は持たず、`@/lib/map/layers/point-motion` が持つ。
 * いつ動きを始めるかは持たず、`@/components/map/use-selection-change` が地図の移動が終わってから返す選択の変化を受けて始める。
 *
 * 動きの終わりの値（選択中の芯の大きさ・静止した輪）はレイヤの定義が持ち、このフックは動いている間だけ paint を上書きする。
 * `prefers-reduced-motion` が有効な端末では動きを始めず、レイヤの定義どおりの静止した芯と輪だけが描かれる。
 */

import { type RefObject, useEffect } from "react";
import type { MapRef } from "react-map-gl/maplibre";
import { readReducedMotion } from "@/components/map/reduced-motion";
import type { SelectionChange } from "@/components/map/use-selection-change";
import {
  coreRadiusOf,
  POINT_MOTION,
  pulseRingAt,
  releaseScaleAt,
  tapScaleAt,
} from "@/lib/map/layers/point-motion";
import { SELECTED_SERIES_RING_LAYER } from "@/lib/map/layers/selected-series-ring";
import { SERIES_CIRCLE_LAYER } from "@/lib/map/layers/shared";

/**
 * `step` を、始めてからの経過時間（ミリ秒）を渡して毎フレーム呼び、`step` が false を返したら止める。
 * 返す関数を呼ぶと、次のフレームを待たずに止める。
 */
function runFrames(step: (elapsedMs: number) => boolean): () => void {
  let frame = 0;
  let startedAt: number | null = null;

  const tick = (now: number) => {
    startedAt ??= now;

    if (step(now - startedAt)) {
      frame = requestAnimationFrame(tick);
    }
  };

  frame = requestAnimationFrame(tick);

  return () => cancelAnimationFrame(frame);
}

type UsePointMotionArgs = {
  mapRef: RefObject<MapRef | null>;
  /** `useSelectionChange` が地図の移動が終わってから返した選択の変化で、まだ選択が変わっていなければ null。 */
  settled: SelectionChange | null;
};

/**
 * 選択の変化（`settled`）を受けるたびに、選んだシリーズの芯を一度縮めてから大きくし、直前に選んでいたシリーズの芯を元の大きさへ戻し、選んだシリーズの輪を広げながら消すのを繰り返す。
 * 選択を外した変化を受けたら輪の動きを止め、輪の半径と不透明度をレイヤの定義の値へ戻す。
 *
 * スタイルの読み込みの前でレイヤが無いフレームでは、paint を設定しない。
 */
export function usePointMotion({ mapRef, settled }: UsePointMotionArgs): void {
  useEffect(() => {
    const map = mapRef.current?.getMap();

    if (map === undefined || settled === null || readReducedMotion()) {
      return;
    }

    const { seriesId, releasedSeriesId } = settled;

    return runFrames((elapsedMs) => {
      if (map.getLayer(SERIES_CIRCLE_LAYER.id) !== undefined) {
        map.setPaintProperty(
          SERIES_CIRCLE_LAYER.id,
          "circle-radius",
          coreRadiusOf({
            selectedSeriesId: seriesId,
            selectedScale: tapScaleAt(elapsedMs),
            releasedSeriesId,
            releasedScale: releaseScaleAt(elapsedMs),
          }),
        );
      }

      return elapsedMs < POINT_MOTION["duration-tap"];
    });
  }, [mapRef, settled]);

  const pulsingSeriesId = settled?.seriesId ?? null;

  useEffect(() => {
    const map = mapRef.current?.getMap();

    if (map === undefined || pulsingSeriesId === null || readReducedMotion()) {
      return;
    }

    const ringId = SELECTED_SERIES_RING_LAYER.id;
    const stop = runFrames((elapsedMs) => {
      if (map.getLayer(ringId) !== undefined) {
        const { radius, opacity } = pulseRingAt(elapsedMs);

        map.setPaintProperty(ringId, "circle-radius", radius);
        map.setPaintProperty(ringId, "circle-stroke-opacity", opacity);
      }

      return true;
    });

    return () => {
      stop();

      if (map.getLayer(ringId) !== undefined) {
        const paint = SELECTED_SERIES_RING_LAYER.paint;

        map.setPaintProperty(ringId, "circle-radius", paint?.["circle-radius"]);
        map.setPaintProperty(
          ringId,
          "circle-stroke-opacity",
          paint?.["circle-stroke-opacity"],
        );
      }
    };
  }, [mapRef, pulsingSeriesId]);
}
