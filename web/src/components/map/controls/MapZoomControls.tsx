"use client";

/**
 * 地図を拡大する・縮小するボタンを、1 枚の枠の中に縦に並べた部品を置く。
 * いつ出すかは持たず、使う側が決める。
 *
 * 地図は `useMap` から受け取るので、`MapLibreMap` の子孫に置く。
 */

import type { MouseEvent } from "react";
import { type MapRef, useMap } from "react-map-gl/maplibre";
import MinusIcon from "@/components/icons/MinusIcon";
import PlusIcon from "@/components/icons/PlusIcon";
import { CONTROL_DURATION_MS } from "@/components/map/controls/control-duration";
import MapControlButton from "@/components/map/controls/MapControlButton";
import { useMapCameraValue } from "@/components/map/controls/use-map-camera-value";
import {
  getVisibleCenter,
  type ViewPadding,
} from "@/components/map/use-map-viewport";
import { canZoomIn, canZoomOut, type MapZoomState } from "@/lib/map/map-zoom";

type MapZoomControlsProps = {
  /** いま開いているパネルに隠れる分の、視野の余白。 */
  viewPadding: ViewPadding;
};

/** 地図から、ズームの判定に使う値を読む。 */
function readZoomState(map: MapRef): MapZoomState {
  return {
    zoom: map.getZoom(),
    minZoom: map.getMinZoom(),
    maxZoom: map.getMaxZoom(),
    heightPx: map.getContainer().clientHeight,
  };
}

/** 拡大のボタンと縮小のボタンを、上からこの順に、線で区切って描く。 */
export default function MapZoomControls({ viewPadding }: MapZoomControlsProps) {
  const map = useMap().current ?? null;
  const isZoomInEnabled = useMapCameraValue(
    map,
    (current) => canZoomIn(readZoomState(current)),
    false,
  );
  const isZoomOutEnabled = useMapCameraValue(
    map,
    (current) => canZoomOut(readZoomState(current)),
    false,
  );

  /**
   * 地図を、パネルに隠れない領域の中央の地点を動かさずに `levels` 段だけ拡大する（負なら縮小する）。
   * 地図が持つ余白はパネルを開閉しても変わらないので、焦点を渡さないと、閉じたパネルの分だけずれる。
   * 押下のイベントを `originalEvent` に渡し、ドラッグと同じ利用者の操作として、候補の一覧とツールチップを閉じさせる。
   */
  function zoomBy(levels: number, event: MouseEvent<HTMLButtonElement>): void {
    if (map === null) {
      return;
    }

    const { clientWidth, clientHeight } = map.getContainer();

    map.easeTo(
      {
        zoom: map.getZoom() + levels,
        around: map.unproject(
          getVisibleCenter(viewPadding, {
            width: clientWidth,
            height: clientHeight,
          }),
        ),
        duration: CONTROL_DURATION_MS,
      },
      { originalEvent: event.nativeEvent },
    );
  }

  return (
    <div
      data-map-controls
      className="flex flex-col items-center overflow-hidden rounded-control-inner bg-paper shadow-sm"
    >
      <MapControlButton
        variant="floatingCell"
        size="cell"
        label="拡大"
        icon={<PlusIcon className="size-4.5" />}
        isDisabled={!isZoomInEnabled}
        onPress={(event) => zoomBy(1, event)}
      />
      <div aria-hidden="true" className="h-px w-5 bg-rule" />
      <MapControlButton
        variant="floatingCell"
        size="cell"
        label="縮小"
        icon={<MinusIcon className="size-4.5" />}
        isDisabled={!isZoomOutEnabled}
        onPress={(event) => zoomBy(-1, event)}
      />
    </div>
  );
}
