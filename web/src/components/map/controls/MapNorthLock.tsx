"use client";

/**
 * 描いている間、地図を北が上の向きに固定する部品を置く。
 * マウスのドラッグで回す操作は持たず、`MapCanvas` が `dragRotate` で止める。
 *
 * 地図は `useMap` から受け取るので、`MapLibreMap` の子孫に置く。
 */

import { useEffect } from "react";
import { useMap } from "react-map-gl/maplibre";

/**
 * 地図の北を上に戻し、タッチとキーボードで回せなくする。
 * 描くのをやめると、また回せるようにする。
 * 画面には何も出さない。
 */
export default function MapNorthLock() {
  const map = useMap().current ?? null;

  useEffect(() => {
    if (map === null) {
      return;
    }

    // `useMap` の地図は、型にはあっても、操作のハンドラを実行時に持たない。
    const { touchZoomRotate, keyboard } = map.getMap();

    touchZoomRotate.disableRotation();
    keyboard.disableRotation();

    // スマホの幅で回した後に画面を広げると、北を上に戻すボタンが無くなる。
    if (map.getBearing() !== 0) {
      map.easeTo({ bearing: 0, duration: 0 });
    }

    return () => {
      touchZoomRotate.enableRotation();
      keyboard.enableRotation();
    };
  }, [map]);

  return null;
}
