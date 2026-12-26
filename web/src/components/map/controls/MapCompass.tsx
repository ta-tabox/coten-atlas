"use client";

/**
 * 地図の向きを針で示し、押すと北を上に戻すコンパスのボタンを置く。
 * いつ出すかは持たず、使う側が決める。
 *
 * 地図は `useMap` から受け取るので、`MapLibreMap` の子孫に置く。
 */

import { useMap } from "react-map-gl/maplibre";
import CompassIcon from "@/components/icons/CompassIcon";
import { CONTROL_DURATION_MS } from "@/components/map/controls/control-duration";
import MapControlButton from "@/components/map/controls/MapControlButton";
import { useMapCameraValue } from "@/components/map/controls/use-map-camera-value";

/**
 * 針の赤い側がいつも地図の北を指すコンパスを描く。
 * 地図を回せることが分かるよう、北が上のときも出す。
 */
export default function MapCompass() {
  const map = useMap().current ?? null;
  const bearing = useMapCameraValue(map, (current) => current.getBearing(), 0);

  return (
    <div data-map-controls>
      <MapControlButton
        variant="floating"
        size="iconLarge"
        label="北を上に戻す"
        icon={
          <CompassIcon
            className="size-6"
            style={{ transform: `rotate(${-bearing}deg)` }}
          />
        }
        // 押下のイベントを `originalEvent` に渡し、ドラッグと同じ利用者の操作として、候補の一覧とツールチップを閉じさせる。
        onPress={(event) =>
          map?.resetNorth(
            { duration: CONTROL_DURATION_MS },
            { originalEvent: event.nativeEvent },
          )
        }
      />
    </div>
  );
}
