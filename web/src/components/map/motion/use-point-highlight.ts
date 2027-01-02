"use client";

/**
 * 年表のカードが指すシリーズの点とクラスターを、一度弾ませてから少し大きく保ち、指さなくなったら元の大きさへ戻すフックを置く。
 * どの点とクラスターを目立たせるかは `@/lib/map/highlight-targets` が、経過時間ごとの倍率は `@/lib/map/layers/point-highlight` が求める。
 *
 * 倍率は feature-state に設定し、レイヤの paint と filter は書き換えない。
 * 動きを減らす設定（`prefers-reduced-motion`）の端末では、動かさずに大きさだけをすぐ切り替える。
 */

import { type RefObject, useEffect, useRef } from "react";
import type { MapRef } from "react-map-gl/maplibre";
import { readReducedMotion } from "@/components/motion/reduced-motion";
import type { HighlightTarget } from "@/lib/map/highlight-targets";
import {
  HIGHLIGHT_SCALE_STATE,
  highlightScaleAt,
} from "@/lib/map/layers/point-highlight";
import { releaseScaleAt } from "@/lib/map/layers/point-motion";
import { getPresenceChange } from "@/lib/map/layers/point-presence";
import { MOTION_TOKENS } from "@/lib/motion/tokens";

type MapInstance = ReturnType<MapRef["getMap"]>;

/** 目立たせている途中か、元の大きさへ戻る途中の、点かクラスター 1 つの状態。 */
type HighlightMotion = {
  target: HighlightTarget;
  /** false なら、元の大きさへ戻る途中である。 */
  isHighlighted: boolean;
  /** 動きを始めた時刻（`performance.now()` のミリ秒）。 */
  startedAt: number;
  startScale: number;
  /** 最後に地図へ設定した倍率。 */
  scale: number;
};

/**
 * 目立たせる点とクラスター（`targets`）を前の描画と比べ、`motions` のうち、加わったものを目立たせる動きに、外れたものを戻す動きに替える。
 * 替えた動きがあれば true を返す。
 */
function updateMotions(
  motions: Map<string, HighlightMotion>,
  targets: readonly HighlightTarget[],
): boolean {
  const current = new Map(
    targets.map((target) => [`${target.source}/${target.id}`, target]),
  );
  const highlightedKeys = [...motions]
    .filter(([, { isHighlighted }]) => isHighlighted)
    .map(([key]) => key);
  const { appearingIds, disappearingIds } = getPresenceChange(highlightedKeys, [
    ...current.keys(),
  ]);
  const changedKeys = [...appearingIds, ...disappearingIds];
  const startedAt = performance.now();

  for (const key of changedKeys) {
    const motion = motions.get(key);
    const target = current.get(key) ?? motion?.target;

    if (target === undefined) {
      continue;
    }

    const scale = motion?.scale ?? 1;

    motions.set(key, {
      target,
      isHighlighted: current.has(key),
      startedAt,
      startScale: scale,
      scale,
    });
  }

  return changedKeys.length > 0;
}

/**
 * `motions` の倍率を、時刻（`now`、ミリ秒）の値で feature-state へ設定し、動き終えていないものがあれば true を返す。
 * 元の大きさへ戻り終えたものは、feature-state を外して `motions` から除く。
 */
function paintMotions(
  map: MapInstance,
  motions: Map<string, HighlightMotion>,
  now: number,
): boolean {
  let isMoving = false;

  for (const [key, motion] of motions) {
    const { target, isHighlighted, startedAt, startScale } = motion;

    // スタイルを読み直すと source ごと feature-state が消え、`setFeatureState` は throw する。
    if (map.getSource(target.source) === undefined) {
      motions.delete(key);

      continue;
    }

    const elapsedMs = now - startedAt;
    const durationMs =
      MOTION_TOKENS[isHighlighted ? "duration-tap" : "duration-release"];

    if (!isHighlighted && elapsedMs >= durationMs) {
      motions.delete(key);
      map.removeFeatureState(target, HIGHLIGHT_SCALE_STATE);

      continue;
    }

    motion.scale = isHighlighted
      ? highlightScaleAt(elapsedMs, startScale)
      : releaseScaleAt(elapsedMs, startScale);
    map.setFeatureState(target, { [HIGHLIGHT_SCALE_STATE]: motion.scale });
    isMoving ||= elapsedMs < durationMs;
  }

  return isMoving;
}

type UsePointHighlightArgs = {
  mapRef: RefObject<MapRef | null>;
  /** `getHighlightTargets` が返した、目立たせる点とクラスターで、無ければ空配列。 */
  targets: readonly HighlightTarget[];
};

/**
 * 描画のたびに `targets` を前の描画と比べ、加わった点とクラスターを目立たせ、外れたものを元の大きさへ戻す。
 * `targets` の中身が前の描画と同じなら、配列が新しくても動きを始め直さない。
 */
export function usePointHighlight({
  mapRef,
  targets,
}: UsePointHighlightArgs): void {
  const motions = useRef(new Map<string, HighlightMotion>()).current;
  const frame = useRef<number | null>(null);

  useEffect(() => {
    const map = mapRef.current?.getMap();

    if (map === undefined || !updateMotions(motions, targets)) {
      return;
    }

    if (readReducedMotion()) {
      paintMotions(map, motions, Number.POSITIVE_INFINITY);

      return;
    }

    frame.current ??= requestAnimationFrame(function tick(now) {
      frame.current = paintMotions(map, motions, now)
        ? requestAnimationFrame(tick)
        : null;
    });
  }, [mapRef, targets, motions]);

  // 開発時の Fast Refresh は外さずに片付けと再実行を挟むので、止めた後に動きを始め直せるよう `frame` を空にする。
  useEffect(
    () => () => {
      if (frame.current !== null) {
        cancelAnimationFrame(frame.current);
        frame.current = null;
      }
    },
    [],
  );
}
