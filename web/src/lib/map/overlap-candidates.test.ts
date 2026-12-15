import { describe, expect, it } from "vitest";
import { getNearestTarget, type HitTarget } from "@/lib/map/overlap-candidates";

const PRESSED = { x: 100, y: 100 };

/** 画面の位置 (`x`, `y`) にある、`seriesIds` を持つ feature。 */
function targetAt(x: number, seriesIds: string[]): HitTarget {
  return { x, y: 100, seriesIds, coordinates: [0, 0] };
}

describe("getNearestTarget", () => {
  it("当たった feature が無ければ undefined を返す", () => {
    expect(getNearestTarget(PRESSED, [])).toBeNull();
  });

  it("押した位置に最も近い 1 件を返し、近くにある別の feature のシリーズは混ぜない", () => {
    const cluster = targetAt(104, ["a", "b"]);
    const single = targetAt(110, ["c"]);

    expect(getNearestTarget(PRESSED, [single, cluster])).toBe(cluster);
  });

  it("クラスターの縁を押しても、近い単独の点が混ざらず、クラスターのシリーズだけを持つ", () => {
    const cluster = targetAt(85, ["a", "b"]);
    const single = targetAt(95, ["c"]);

    expect(
      getNearestTarget({ x: 78, y: 100 }, [cluster, single])?.seriesIds,
    ).toEqual(["a", "b"]);
  });

  it("距離が等しい feature は、先に並んだ 1 件を返す", () => {
    const upper = targetAt(100, ["upper"]);
    const lower = targetAt(100, ["lower"]);

    expect(getNearestTarget(PRESSED, [upper, lower])).toBe(upper);
  });
});
