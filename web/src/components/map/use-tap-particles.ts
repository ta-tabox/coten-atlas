"use client";

/**
 * 粒を飛ばす点の状態を持ち、地図のクリックと移動から更新するフックを置く。
 * 粒の描き方は持たず、`@/components/map/TapParticles` が持つ。
 */

import { type RefObject, useCallback, useState } from "react";
import type { MapLayerMouseEvent, MapRef } from "react-map-gl/maplibre";
import { listPointsUnder } from "@/components/map/points-under";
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
 * `id` は押すたびに増やす連番で、同じ点を続けて押したときにも粒を最初から飛ばし直す。
 */
export type TapParticlesView = {
  id: number;
  /** 粒を飛ばす点の、地図の左上からの位置。 */
  anchor: ScreenPoint;
};

type UseTapParticlesArgs = {
  mapRef: RefObject<MapRef | null>;
};

/**
 * 粒を飛ばす点の状態を持つ。
 * `view` は粒を飛ばしている間だけ値を持ち、飛ばしていないときは null である。
 */
export function useTapParticles({ mapRef }: UseTapParticlesArgs) {
  const [tapped, setTapped] = useState<ParticlesState | null>(null);

  // `TapParticles` は粒が消える時間を `clear` の同一性ごとに測るので、描画のたびに作り直さない。
  const clear = useCallback(() => setTapped(null), []);

  /**
   * 地図のクリック（`event`）が当たった点のうち、`seriesId` のシリーズの点から粒を飛ばす。
   * `seriesId` が null か、その点が見つからなければ何もしない。
   */
  function scatterAt(event: MapLayerMouseEvent, seriesId: string | null): void {
    const map = mapRef.current;
    const point =
      map === null
        ? undefined
        : listPointsUnder(map, event).find(
            (under) => under.seriesId === seriesId,
          );

    if (point === undefined) {
      return;
    }

    setTapped((current) => ({
      id: (current?.id ?? 0) + 1,
      coordinates: point.coordinates,
      anchor: { x: point.x, y: point.y },
    }));
  }

  /** 地図が動くたびに、粒を飛ばしている点の画面上の位置を取り直す。 */
  function updateAnchor(): void {
    const map = mapRef.current;

    if (map === null) {
      return;
    }

    setTapped((current) => {
      if (current === null) {
        return null;
      }

      const { x, y } = map.project(current.coordinates);

      return { ...current, anchor: { x, y } };
    });
  }

  const view: TapParticlesView | null =
    tapped === null ? null : { id: tapped.id, anchor: tapped.anchor };

  return { view, scatterAt, updateAnchor, clear };
}
