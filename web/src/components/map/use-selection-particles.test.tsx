/**
 * 地図の実物を使わず、`project` だけを持つ偽の地図を `mapRef` に渡して、フックの振る舞いを見る。
 * 偽の地図の `project` は経度と緯度に `offset` を足した値を画面の位置（px）にするので、テストは `offset` で地図の移動を表せる。
 */

import { act, renderHook } from "@testing-library/react";
import type { MapRef } from "react-map-gl/maplibre";
import { beforeEach, describe, expect, it } from "vitest";
import { useSelectionParticles } from "@/components/map/use-selection-particles";
import type { SettledSelection } from "@/components/map/use-settled-selection";

let offset = 0;

const mapRef = {
  current: {
    project: ([x, y]: [number, number]) => ({ x: x + offset, y: y + offset }),
  } as unknown as MapRef,
};

/** `seriesId` を選び、代表点が `coordinates` にある選択の変化を、連番 `id` で作る。 */
function settledOf(
  id: number,
  seriesId: string | null,
  coordinates: [number, number] | null,
): SettledSelection {
  return { id, seriesId, releasedSeriesId: null, coordinates };
}

/** `settled` を渡してフックを描画し、`rerender` で次の選択の変化を渡せるようにする。 */
function renderParticles(settled: SettledSelection | null) {
  return renderHook(
    (props) => useSelectionParticles({ mapRef, settled: props }),
    { initialProps: settled },
  );
}

beforeEach(() => {
  offset = 0;
});

describe("useSelectionParticles", () => {
  it("選択の変化を受けると、選んだシリーズの代表点の画面上の位置から粒を飛ばす", () => {
    const { result } = renderParticles(settledOf(1, "sparta", [120, 80]));

    expect(result.current.view?.anchor).toEqual({ x: 120, y: 80 });
  });

  it("選択を外した変化と、代表点の無いシリーズの選択では粒を飛ばさない", () => {
    const { result, rerender } = renderParticles(settledOf(1, null, null));

    expect(result.current.view).toBeNull();

    rerender(settledOf(2, "unlocated", null));

    expect(result.current.view).toBeNull();
  });

  it("次の選択の変化を受けると、粒を飛ばし直すために id を変える", () => {
    const { result, rerender } = renderParticles(
      settledOf(1, "sparta", [120, 80]),
    );

    const first = result.current.view?.id;

    rerender(settledOf(2, "athens", [120, 80]));

    expect(result.current.view?.id).not.toBe(first);
  });

  it("地図が動くと、粒を飛ばしている点の画面上の位置を取り直す", () => {
    const { result } = renderParticles(settledOf(1, "sparta", [120, 80]));

    offset = 10;
    act(() => {
      result.current.updateAnchor();
    });

    expect(result.current.view?.anchor).toEqual({ x: 130, y: 90 });
  });

  it("clear を呼ぶと、粒を飛ばしていない状態に戻る", () => {
    const { result } = renderParticles(settledOf(1, "sparta", [120, 80]));

    act(() => {
      result.current.clear();
    });

    expect(result.current.view).toBeNull();
  });
});
