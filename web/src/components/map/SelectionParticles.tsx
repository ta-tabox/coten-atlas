"use client";

/**
 * シリーズを選んだ直後に、選んだシリーズの代表点の周りへ小さな粒を放射状に飛ばす部品を置く。
 * いつ選択が変わったかは持たず、`@/components/map/use-selection-change` が返す選択の変化を受けて飛ばす。
 *
 * 粒は地図のデータでなく一度きりの飾りなので、MapLibre のレイヤでなく地図に重ねた要素で描き、地図が動くたびに代表点の画面上の位置へ置き直す。
 * 粒の位置はほかの部品が読まないので、位置の状態も地図の移動の購読もこの部品の中に閉じる。
 * `prefers-reduced-motion` の端末では粒を描かない。
 */

import { type CSSProperties, useEffect, useState } from "react";
import { useMap } from "react-map-gl/maplibre";
import type { SelectionChange } from "@/components/map/use-selection-change";
import type { ScreenPoint } from "@/lib/map/overlap-candidates";

/** 飛ばす粒の数。 */
const PARTICLE_COUNT = 15;

/** 粒の色の Tailwind のユーティリティで、粒の順に繰り返して使う。 */
const PARTICLE_COLOR_CLASSES = [
  "bg-particle-1",
  "bg-particle-2",
  "bg-particle-3",
  "bg-particle-4",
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

type SelectionParticlesProps = {
  /** `useSelectionChange` が返した選択の変化で、まだ選択が変わっていなければ null。 */
  change: SelectionChange | null;
};

/** 粒を飛ばしている代表点と、粒を飛ばし直すための選択の変化の連番。 */
type Origin = { id: number; coordinates: [number, number] };

/**
 * 選択の変化（`change`）を受けるたびに、選んだシリーズの代表点の画面上の位置から、`PARTICLE_COUNT` 個の粒を大小交互に外へ飛ばし、縮ませて消す。
 * 選択を外した変化と、代表点の無いシリーズの選択では何も描かない。
 */
export default function SelectionParticles({
  change,
}: SelectionParticlesProps) {
  const { current: mapRef } = useMap();
  const [origin, setOrigin] = useState<Origin | null>(null);
  const [anchor, setAnchor] = useState<ScreenPoint | null>(null);

  // 動きを減らす設定の端末では粒を描かないが、そのときも同じ時間で粒の状態を消す。
  useEffect(() => {
    const coordinates = change?.coordinates ?? null;

    if (change === null || coordinates === null) {
      setOrigin(null);

      return;
    }

    setOrigin({ id: change.id, coordinates });

    const timer = setTimeout(() => setOrigin(null), LONGEST_DURATION_MS);

    return () => clearTimeout(timer);
  }, [change]);

  useEffect(() => {
    if (mapRef === undefined || origin === null) {
      return;
    }

    const updateAnchor = () => {
      const { x, y } = mapRef.project(origin.coordinates);

      setAnchor({ x, y });
    };

    updateAnchor();
    mapRef.on("move", updateAnchor);

    return () => {
      mapRef.off("move", updateAnchor);
    };
  }, [mapRef, origin]);

  if (origin === null || anchor === null) {
    return null;
  }

  return (
    <div
      key={origin.id}
      data-selection-particles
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
            className={`absolute top-0 left-0 animate-particle rounded-full ${PARTICLE_COLOR_CLASSES[index % PARTICLE_COLOR_CLASSES.length]}`}
            style={
              {
                width: diameter,
                height: diameter,
                animationDuration: `${durationMs}ms`,
                "--particle-x": `${Math.cos(angle) * distance}px`,
                "--particle-y": `${Math.sin(angle) * distance}px`,
              } as CSSProperties
            }
          />
        );
      })}
    </div>
  );
}
