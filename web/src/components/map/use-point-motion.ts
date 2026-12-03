"use client";

/**
 * 選択が変わったときに芯の半径を縮めてから大きくする動き・外したシリーズの芯を元の半径へ戻す動きと、選択中の輪を広げながら消すのを繰り返す動きを、`requestAnimationFrame` で地図の paint へ毎フレーム設定するフックを置く。
 * 経過時間から半径と不透明度を求める計算は持たず、`@/lib/map/layers/point-motion` が持つ。
 *
 * 動きの終わりの値（選択中の芯の大きさ・静止した輪）はレイヤの定義が持ち、このフックは動いている間だけ paint を上書きする。
 * `prefers-reduced-motion` が有効な端末では動きを始めず、レイヤの定義どおりの静止した芯と輪だけが描かれる。
 */

import { useEffect, useRef } from "react";
import { useMap } from "react-map-gl/maplibre";
import {
  coreRadiusOf,
  POINT_MOTION,
  pulseRingAt,
  releaseScaleAt,
  tapScaleAt,
} from "@/lib/map/layers/point-motion";
import { SELECTED_SERIES_RING_LAYER } from "@/lib/map/layers/selected-series-ring";
import { SERIES_CIRCLE_LAYER } from "@/lib/map/layers/shared";

/** 端末が動きを減らす設定（`prefers-reduced-motion`）なら true を返す。 */
function prefersReducedMotion(): boolean {
  return (
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false
  );
}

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

/**
 * 選んだシリーズ（`selectedSeriesId`）の芯を一度縮めてから大きくし、直前に選んでいたシリーズの芯を元の大きさへ戻し、選択中の輪を広げながら消すのを繰り返す。
 * 選択が無い間は輪の動きを止め、輪の半径と不透明度をレイヤの定義の値へ戻す。
 *
 * 地図の `<Map>` の子の部品から呼ぶ。
 * スタイルの読み込みの前でレイヤが無いフレームでは、paint を設定しない。
 */
export function usePointMotion(selectedSeriesId: string | null): void {
  const { current: mapRef } = useMap();
  const previousSeriesId = useRef(selectedSeriesId);

  useEffect(() => {
    const releasedSeriesId = previousSeriesId.current;

    previousSeriesId.current = selectedSeriesId;

    if (
      mapRef === undefined ||
      releasedSeriesId === selectedSeriesId ||
      prefersReducedMotion()
    ) {
      return;
    }

    const map = mapRef.getMap();

    return runFrames((elapsedMs) => {
      if (map.getLayer(SERIES_CIRCLE_LAYER.id) !== undefined) {
        map.setPaintProperty(
          SERIES_CIRCLE_LAYER.id,
          "circle-radius",
          coreRadiusOf({
            selectedSeriesId,
            selectedScale: tapScaleAt(elapsedMs),
            releasedSeriesId,
            releasedScale: releaseScaleAt(elapsedMs),
          }),
        );
      }

      return elapsedMs < POINT_MOTION["duration-tap"];
    });
  }, [mapRef, selectedSeriesId]);

  useEffect(() => {
    if (
      mapRef === undefined ||
      selectedSeriesId === null ||
      prefersReducedMotion()
    ) {
      return;
    }

    const map = mapRef.getMap();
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
  }, [mapRef, selectedSeriesId]);
}
