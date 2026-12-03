"use client";

/**
 * 地図の点を押した直後に、点の周りへ小さな粒を放射状に飛ばす部品を置く。
 * どの点を押したかの判定は持たず、親の `MapCanvas` が押した点を `TapBurstState` で渡す。
 *
 * 粒は地図のデータでなく一度きりの飾りなので、MapLibre のレイヤでなく地図に重ねた要素で描き、地図が動くたびに点の画面上の位置へ置き直す。
 * `prefers-reduced-motion` の端末では粒を描かない。
 */

import { type CSSProperties, useEffect, useState } from "react";
import { useMap } from "react-map-gl/maplibre";
import type { ScreenPoint } from "@/lib/map/overlap-candidates";

/** 飛ばす粒の数。 */
const PARTICLE_COUNT = 15;

/** 粒の色の Tailwind のユーティリティで、粒の順に繰り返して使う。 */
const PARTICLE_COLOR_CLASSES = [
  "bg-burst-1",
  "bg-burst-2",
  "bg-burst-3",
  "bg-burst-4",
] as const;

/** 最も早く消える粒が消えるまでの時間（ミリ秒）。 */
const SHORTEST_DURATION_MS = 500;

/** 粒ごとに消えるまでの時間をずらす幅（ミリ秒）で、粒の順に 0 倍から `DURATION_STEP_COUNT - 1` 倍まで足す。 */
const DURATION_STEP_MS = 100;

const DURATION_STEP_COUNT = 5;

/** 最も長く飛ぶ粒が消えるまでの時間（ミリ秒）。 */
const LONGEST_DURATION_MS =
  SHORTEST_DURATION_MS + DURATION_STEP_MS * (DURATION_STEP_COUNT - 1);

/** 大きい粒と小さい粒の、直径（px）と飛ぶ距離（px）。 */
const PARTICLE_SIZES = [
  { diameter: 6, distance: 30 },
  { diameter: 3, distance: 22 },
] as const;

/**
 * 粒を飛ばす点。
 * `id` は親が押すたびに増やす連番で、同じ点を続けて押したときにも粒を最初から飛ばし直す。
 */
export type TapBurstState = {
  id: number;
  /** 押した点の経度と緯度。 */
  coordinates: [number, number];
};

type TapBurstProps = {
  /** 粒を飛ばしていなければ null。 */
  burst: TapBurstState | null;
  /**
   * 最後の粒が消える時間が過ぎたときに呼ぶので、親は `burst` を null に戻す。
   * 呼ぶまでの時間を `burst` ごとに測るので、親は描画のたびに作り直さない関数を渡す。
   */
  onEnd: () => void;
};

/** `burst` の点の画面上の位置から、`PARTICLE_COUNT` 個の粒を大小交互に外へ飛ばし、縮ませて消す。 */
export default function TapBurst({ burst, onEnd }: TapBurstProps) {
  const { current: mapRef } = useMap();
  const [anchor, setAnchor] = useState<ScreenPoint | null>(null);
  const [longitude, latitude] = burst?.coordinates ?? [0, 0];
  const isBursting = burst !== null;
  const burstId = burst?.id ?? null;

  // 動きを減らす設定の端末では粒を描かないが、そのときも同じ時間で `onEnd` を呼んで親の状態を戻す。
  useEffect(() => {
    if (burstId === null) {
      return;
    }

    const timer = setTimeout(onEnd, LONGEST_DURATION_MS);

    return () => clearTimeout(timer);
  }, [burstId, onEnd]);

  useEffect(() => {
    if (mapRef === undefined || !isBursting) {
      return;
    }

    const updateAnchor = () => {
      const { x, y } = mapRef.project([longitude, latitude]);

      setAnchor({ x, y });
    };

    updateAnchor();
    mapRef.on("move", updateAnchor);

    return () => {
      mapRef.off("move", updateAnchor);
    };
  }, [mapRef, isBursting, longitude, latitude]);

  if (burst === null || anchor === null) {
    return null;
  }

  return (
    <div
      key={burst.id}
      data-tap-burst
      className="pointer-events-none absolute z-10 motion-reduce:hidden"
      style={{ left: anchor.x, top: anchor.y }}
    >
      {Array.from({ length: PARTICLE_COUNT }, (_, index) => {
        const angle = (2 * Math.PI * index) / PARTICLE_COUNT;
        const { diameter, distance } = PARTICLE_SIZES[index % 2];
        const durationMs =
          SHORTEST_DURATION_MS +
          DURATION_STEP_MS * (index % DURATION_STEP_COUNT);

        return (
          <span
            // 粒の並びは描いてから変わらないので、添字を key にしてよい。
            // biome-ignore lint/suspicious/noArrayIndexKey: 粒は添字のほかに見分ける値を持たない。
            key={index}
            className={`absolute top-0 left-0 animate-burst rounded-full ${PARTICLE_COLOR_CLASSES[index % PARTICLE_COLOR_CLASSES.length]}`}
            style={
              {
                width: diameter,
                height: diameter,
                animationDuration: `${durationMs}ms`,
                "--burst-x": `${Math.cos(angle) * distance}px`,
                "--burst-y": `${Math.sin(angle) * distance}px`,
              } as CSSProperties
            }
          />
        );
      })}
    </div>
  );
}
