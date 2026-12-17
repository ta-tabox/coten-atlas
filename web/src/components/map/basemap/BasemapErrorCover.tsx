"use client";

/**
 * ベースマップを表示できなかったときに、地図を海の色で覆い、再読み込みを促す知らせを載せる部品を置く。
 * 失敗の判定は持たず、`useBasemapFailure` が持つ。
 */

import BasemapErrorNotice from "@/components/map/basemap/BasemapErrorNotice";
import { BASEMAP_COLORS } from "@/lib/map/basemap-colors";

/** 自分の大きさいっぱいを海の色で塗り、上から 3 分の 1 の高さに知らせを置く。 */
export default function BasemapErrorCover() {
  return (
    <div
      className="relative h-full"
      style={{ backgroundColor: BASEMAP_COLORS.water }}
    >
      <div className="absolute inset-x-0 top-1/3 flex justify-center px-4">
        <BasemapErrorNotice onReload={() => window.location.reload()} />
      </div>
    </div>
  );
}
