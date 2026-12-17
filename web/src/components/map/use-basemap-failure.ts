"use client";

/**
 * 地図が出した error から、ベースマップを表示できなかったかを判定するフックを置く。
 * 失敗を知らせる見た目は持たず、`BasemapErrorCover` が持つ。
 */

import { useState } from "react";
import type { ErrorEvent as MapErrorEvent } from "react-map-gl/maplibre";

/**
 * ベースマップを表示できなかったか（`isBasemapFailed`）と、地図の `onError` に渡す `reportMapError` を返す。
 *
 * タイルは 1 枚ずつ失敗し、残りのタイルが描けている地図の上に知らせを出すと地図全体の失敗に読めるので、スタイルが届いた後の失敗では `isBasemapFailed` を true にしない。
 */
export function useBasemapFailure(): {
  isBasemapFailed: boolean;
  reportMapError: (event: MapErrorEvent) => void;
} {
  const [isBasemapFailed, setIsBasemapFailed] = useState(false);

  /**
   * MapLibre が出した `event` の error を `console.error` に出力し、地図がスタイルを読めていなければ、ベースマップを表示できなかったとする。
   *
   * `onError` を渡すと react-map-gl は error を `console.error` に出力しなくなるので、`scripts/smoke.ts` が失敗を検出できるように出力する。
   */
  function reportMapError(event: MapErrorEvent): void {
    console.error(event.error);

    // MapLibre の getStyle は、スタイルの JSON を読み終えるまで undefined を返す。
    if (event.target.getStyle() === undefined) {
      setIsBasemapFailed(true);
    }
  }

  return { isBasemapFailed, reportMapError };
}
