"use client";

/**
 * 選んだシリーズの代表点から粒を飛ばす状態を持ち、選択の変化と地図の移動から更新するフックを置く。
 * 粒の描き方は持たず、`@/components/map/SelectionParticles` が持つ。
 * いつ粒を飛ばすかは持たず、`@/components/map/use-selection-change` が選んだ時点で返す選択の変化を受けて飛ばす。
 */

import { type RefObject, useCallback, useEffect, useState } from "react";
import type { MapRef } from "react-map-gl/maplibre";
import type { SelectionChange } from "@/components/map/use-selection-change";
import type { ScreenPoint } from "@/lib/map/overlap-candidates";

/**
 * 粒を飛ばしている点。
 * `anchor` は点の画面上の位置で、地図が動くたびに更新する。
 */
type ParticlesState = {
  id: number;
  coordinates: [number, number];
  anchor: ScreenPoint;
};

/**
 * 粒を描くのに要る値。
 * `id` は選択が変わるたびに変わり、粒を最初から飛ばし直す。
 */
export type SelectionParticlesView = {
  id: number;
  /** 粒を飛ばす点の、地図の左上からの位置。 */
  anchor: ScreenPoint;
};

type UseSelectionParticlesArgs = {
  mapRef: RefObject<MapRef | null>;
  /** `useSelectionChange` が選んだ時点で返した選択の変化で、まだ選択が変わっていなければ null。 */
  changed: SelectionChange | null;
};

/**
 * 選択の変化（`changed`）を受けるたびに、選んだシリーズの代表点から粒を飛ばす状態を持つ。
 * `view` は粒を飛ばしている間だけ値を持ち、選択を外した変化と、代表点の無いシリーズの選択では null のままである。
 */
export function useSelectionParticles({
  mapRef,
  changed,
}: UseSelectionParticlesArgs) {
  const [particles, setParticles] = useState<ParticlesState | null>(null);

  // `SelectionParticles` は粒が消える時間を `clear` の同一性ごとに測るので、描画のたびに作り直さない。
  const clear = useCallback(() => setParticles(null), []);

  useEffect(() => {
    const map = mapRef.current;
    const coordinates = changed?.coordinates ?? null;

    if (map === null || changed === null || coordinates === null) {
      return;
    }

    const { x, y } = map.project(coordinates);

    setParticles({ id: changed.id, coordinates, anchor: { x, y } });
  }, [mapRef, changed]);

  /** 地図が動くたびに、粒を飛ばしている点の画面上の位置を取り直す。 */
  function updateAnchor(): void {
    const map = mapRef.current;

    if (map === null) {
      return;
    }

    setParticles((current) => {
      if (current === null) {
        return null;
      }

      const { x, y } = map.project(current.coordinates);

      return { ...current, anchor: { x, y } };
    });
  }

  const view: SelectionParticlesView | null =
    particles === null ? null : { id: particles.id, anchor: particles.anchor };

  return { view, updateAnchor, clear };
}
