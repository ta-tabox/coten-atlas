"use client";

/**
 * シリーズを選んだ直後に、選んだ点の周りへ小さな粒を放射状に飛ばす部品を置く。
 * どの点から飛ばすかと、地図が動いたときの点の位置の取り直しは持たず、`@/components/map/use-selection-particles` が持つ。
 *
 * 粒は地図のデータでなく一度きりの飾りなので、MapLibre のレイヤでなく地図に重ねた要素で描く。
 * `prefers-reduced-motion` の端末では粒を描かない。
 */

import { type CSSProperties, useEffect } from "react";
import type { SelectionParticlesView } from "@/components/map/use-selection-particles";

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
  /** 粒を飛ばしていなければ null。 */
  origin: SelectionParticlesView | null;
  /**
   * 最後の粒が消える時間が過ぎたときに呼ぶので、親は `origin` を null に戻す。
   * 呼ぶまでの時間を `origin` ごとに測るので、親は描画のたびに作り直さない関数を渡す。
   */
  onEnd: () => void;
};

/** `origin` の点の画面上の位置から、`PARTICLE_COUNT` 個の粒を大小交互に外へ飛ばし、縮ませて消す。 */
export default function SelectionParticles({
  origin,
  onEnd,
}: SelectionParticlesProps) {
  const originId = origin?.id ?? null;

  // 動きを減らす設定の端末では粒を描かないが、そのときも同じ時間で `onEnd` を呼んで親の状態を戻す。
  useEffect(() => {
    if (originId === null) {
      return;
    }

    const timer = setTimeout(onEnd, LONGEST_DURATION_MS);

    return () => clearTimeout(timer);
  }, [originId, onEnd]);

  if (origin === null) {
    return null;
  }

  return (
    <div
      key={origin.id}
      data-selection-particles
      className="pointer-events-none absolute z-10 motion-reduce:hidden"
      style={{ left: origin.anchor.x, top: origin.anchor.y }}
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
