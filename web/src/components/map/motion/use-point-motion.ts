"use client";

/**
 * 選択に応じた点のアニメーションを、`requestAnimationFrame` で地図の paint へ毎フレーム設定するフックを置く。
 * どう動くかは持たず、経過時間から値を求める `@/lib/map/layers/point-motion` が持つ。
 * いつ動きを始めるかは持たず、`@/components/map/motion/use-selection-change` が返す選択の変化を受けて始める。
 *
 * 動きの終わりの値（選択中の芯の大きさ・静止した輪）はレイヤの定義が持ち、このフックは動いている間だけ paint を上書きする。
 * `prefers-reduced-motion` が有効な端末では動きを始めず、レイヤの定義どおりの静止した芯と輪だけが描かれる。
 */

import { type RefObject, useEffect } from "react";
import type { MapRef } from "react-map-gl/maplibre";
import type { SelectionChange } from "@/components/map/motion/use-selection-change";
import { readReducedMotion } from "@/components/motion/reduced-motion";
import {
  getCoreRadius,
  pulseRingAt,
  releaseScaleAt,
  SELECTED_CORE_SCALE,
  tapScaleAt,
} from "@/lib/map/layers/point-motion";
import { getScaledRadius } from "@/lib/map/layers/point-scale";
import { SELECTED_SERIES_RING_LAYER } from "@/lib/map/layers/selected-series-ring";
import { SELECTED_ABOVE_CLUSTER_LAYER_IDS } from "@/lib/map/layers/series-circle";
import { SERIES_CIRCLE_LAYER } from "@/lib/map/layers/shared";
import { MOTION_TOKENS } from "@/lib/motion/tokens";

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
  /** `useSelectionChange` が返した選択の変化で、まだ選択が変わっていなければ null。 */
  change: SelectionChange | null;
};

/**
 * 選択の変化（`change`）を受けるたびに、選んだ点と外した点のアニメーションを始める。
 * 選択を外したら輪の動きを止め、輪をレイヤの定義の形へ戻す。
 *
 * スタイルの読み込みの前でレイヤが無いフレームでは、paint を設定しない。
 */
export function usePointMotion({ mapRef, change }: UsePointMotionArgs): void {
  useEffect(() => {
    const map = mapRef.current?.getMap();

    if (map === undefined || change === null || readReducedMotion()) {
      return;
    }

    const { selectedSeriesId, previousSeriesId } = change;

    return runFrames((elapsedMs) => {
      // 選んだ点はクラスターの上のレイヤに、外した点は元のレイヤにあるので、同じ半径の式を両方へ設定する。
      for (const layerId of [
        SERIES_CIRCLE_LAYER.id,
        SELECTED_ABOVE_CLUSTER_LAYER_IDS.core,
      ]) {
        if (map.getLayer(layerId) !== undefined) {
          map.setPaintProperty(
            layerId,
            "circle-radius",
            getScaledRadius(
              getCoreRadius({
                selectedSeriesId,
                selectedScale: tapScaleAt(elapsedMs),
                previousSeriesId,
                previousScale: releaseScaleAt(elapsedMs, SELECTED_CORE_SCALE),
              }),
            ),
          );
        }
      }

      return elapsedMs < MOTION_TOKENS["duration-tap"];
    });
  }, [mapRef, change]);

  const pulsingSeriesId = change?.selectedSeriesId ?? null;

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
