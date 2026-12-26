"use client";

/**
 * 地図のズームや向きから求める真偽値を、地図が動くたびに読み直すフックを置く。
 * 何を求めるかは持たず、呼ぶ部品が関数で渡す。
 */

import { useCallback, useSyncExternalStore } from "react";
import type { MapRef } from "react-map-gl/maplibre";

/**
 * `map` を `read` に渡して得た真偽値を返し、地図が動いて値が変わったときに再描画する。
 * `map` が null の間は false を返す。
 */
export function useMapCameraFlag(
  map: MapRef | null,
  read: (map: MapRef) => boolean,
): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      map?.on("move", onChange);

      return () => {
        map?.off("move", onChange);
      };
    },
    [map],
  );

  return useSyncExternalStore(subscribe, () => map !== null && read(map));
}
