"use client";

/**
 * シリーズを選んだ瞬間に、選んだ点から粒を飛び散らせる部品を置く。
 * いつ選択が変わったかは持たず、`@/components/map/motion/use-selection-change` が返す選択の変化を受けて飛ばす。
 *
 * 粒は地図のデータでなく一度きりの飾りなので、MapLibre のレイヤでなく地図に重ねた要素で描き、地図が動くたびに代表点の画面上の位置へ置き直す。
 * 粒の位置はほかの部品が読まないので、位置の状態も地図の移動の購読もこの部品の中に閉じる。
 * `prefers-reduced-motion` の端末では粒を描かない。
 */

import { type CSSProperties, useEffect, useState } from "react";
import { useMap } from "react-map-gl/maplibre";
import type { SelectionChange } from "@/components/map/motion/use-selection-change";
import type { ScreenPoint } from "@/lib/map/overlap-candidates";
import { toNearestWorldCopy } from "@/lib/map/world-copy";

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
const SHORTEST_DURATION_MS = 700;

/** 粒ごとに消えるまでの時間をずらす幅（ミリ秒）で、粒の順に 0 倍から `DURATION_STEP_COUNT - 1` 倍まで足す。 */
const DURATION_STEP_MS = 125;

const DURATION_STEP_COUNT = 5;

/** 最も長く飛ぶ粒が消えるまでの時間（ミリ秒）。 */
const LONGEST_DURATION_MS =
  SHORTEST_DURATION_MS + DURATION_STEP_MS * (DURATION_STEP_COUNT - 1);

/** 大きい粒と小さい粒の、直径（px）と飛ぶ距離（px）。 */
const PARTICLE_SIZES = [
  { diameter: 8, distance: 42 },
  { diameter: 4, distance: 30 },
] as const;

type SelectionParticlesProps = {
  /** `useSelectionChange` が返した選択の変化で、まだ選択が変わっていなければ null。 */
  change: SelectionChange | null;
};

/** 粒を飛ばしている選択。 */
type Origin = {
  /** 粒を飛ばし直すための、選択の変化の連番。 */
  id: number;
  /** 代表点の経度と緯度。 */
  coordinates: [number, number];
  /** 地図の点か候補の一覧を押して選んでいなければ null。 */
  pressedLongitude: number | null;
};

/**
 * 選択の変化（`change`）を受けるたびに、選んだシリーズの代表点から粒を飛び散らせる。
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
    const coordinates = change?.selectedAnchorCoordinates ?? null;

    if (change === null || coordinates === null) {
      setOrigin(null);

      return;
    }

    setOrigin({
      id: change.id,
      coordinates,
      pressedLongitude: change.pressedLongitude,
    });

    const timer = setTimeout(() => setOrigin(null), LONGEST_DURATION_MS);

    return () => clearTimeout(timer);
  }, [change]);

  useEffect(() => {
    if (mapRef === undefined || origin === null) {
      return;
    }

    // 地図を縮小すると同じ代表点が世界のコピーの数だけ見えるので、押した点のコピーを選び、地図から選んでいなければ地図の中心に近いコピーを選ぶ。
    let centerLongitude = mapRef.getCenter().lng;
    let [longitude, latitude] = toNearestWorldCopy(
      origin.coordinates,
      origin.pressedLongitude ?? centerLongitude,
    );

    const updateAnchor = () => {
      const nextCenterLongitude = mapRef.getCenter().lng;

      // 地図の中心の経度は ±180 度をまたぐと 360 度飛ぶので、粒を置くコピーも同じだけずらす。
      longitude +=
        360 * Math.round((nextCenterLongitude - centerLongitude) / 360);
      centerLongitude = nextCenterLongitude;

      const { x, y } = mapRef.project([longitude, latitude]);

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
      className="pointer-events-none absolute z-(--z-map-decoration) motion-reduce:hidden"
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
