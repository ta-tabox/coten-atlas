"use client";

/**
 * 地図の向きを北に戻す・拡大する・縮小するボタンを縦に並べた部品を置く。
 * 北を上に戻すボタンだけは、地図の向きに応じてこの部品が出し入れする。
 * 並び全体をいつ出すかは持たず、使う側が決める。
 *
 * 地図は `useMap` から受け取るので、`MapLibreMap` の子孫に置く。
 */

import type { MouseEvent } from "react";
import { type MapRef, useMap } from "react-map-gl/maplibre";
import NorthIcon from "@/components/icons/NorthIcon";
import ZoomInIcon from "@/components/icons/ZoomInIcon";
import ZoomOutIcon from "@/components/icons/ZoomOutIcon";
import MapControlButton from "@/components/map/controls/MapControlButton";
import { useMapCameraFlag } from "@/components/map/controls/use-map-camera-flag";
import { canZoomIn, canZoomOut, type MapZoomState } from "@/lib/map/map-zoom";

/**
 * ボタンを一度押したときに、地図が動く時間（ミリ秒）。
 * 端末が動きを減らす設定のときは、MapLibre がこの時間を 0 に置き換える。
 */
const CONTROL_DURATION_MS = 300;

/** 地図から、ズームの判定に使う値を読む。 */
function readZoomState(map: MapRef): MapZoomState {
  return {
    zoom: map.getZoom(),
    minZoom: map.getMinZoom(),
    maxZoom: map.getMaxZoom(),
    heightPx: map.getContainer().clientHeight,
  };
}

/** 地図が回っているか傾いていれば true を返す。 */
function isTurned(map: MapRef): boolean {
  return map.getBearing() !== 0 || map.getPitch() !== 0;
}

/**
 * 北を上に戻すボタン・拡大のボタン・縮小のボタンを、上からこの順に描く。
 * 北を上に戻すボタンは、地図が回っているか傾いている間だけ見せ、見せない間も場所は空けておく。
 */
export default function MapControls() {
  const map = useMap().current ?? null;
  const isNorthShown = useMapCameraFlag(map, isTurned);
  const isZoomInEnabled = useMapCameraFlag(map, (current) =>
    canZoomIn(readZoomState(current)),
  );
  const isZoomOutEnabled = useMapCameraFlag(map, (current) =>
    canZoomOut(readZoomState(current)),
  );

  /**
   * 地図を、拡大・縮小・北を上に戻すのうち、`operation` の操作で動かす。
   * 押下のイベントを `originalEvent` に渡し、ドラッグと同じ利用者の操作として、候補の一覧とツールチップを閉じさせる。
   */
  function move(
    operation: "zoomIn" | "zoomOut" | "resetNorthPitch",
    event: MouseEvent<HTMLButtonElement>,
  ): void {
    map?.[operation](
      { duration: CONTROL_DURATION_MS },
      { originalEvent: event.nativeEvent },
    );
  }

  return (
    // 並びの `div` は操作を受けず、ボタンの間と、見せていないボタンの場所では、下の地図が操作を受ける。
    <div
      data-map-controls
      className="pointer-events-none flex flex-col gap-1.5"
    >
      <div
        data-open={isNorthShown}
        className="flex transition-[opacity,visibility] duration-200 data-[open=false]:invisible data-[open=false]:opacity-0 motion-reduce:transition-none"
      >
        <MapControlButton
          label="北を上に戻す"
          icon={<NorthIcon className="size-4" />}
          onPress={(event) => move("resetNorthPitch", event)}
        />
      </div>
      <MapControlButton
        label="拡大"
        icon={<ZoomInIcon className="size-4" />}
        isDisabled={!isZoomInEnabled}
        onPress={(event) => move("zoomIn", event)}
      />
      <MapControlButton
        label="縮小"
        icon={<ZoomOutIcon className="size-4" />}
        isDisabled={!isZoomOutEnabled}
        onPress={(event) => move("zoomOut", event)}
      />
    </div>
  );
}
