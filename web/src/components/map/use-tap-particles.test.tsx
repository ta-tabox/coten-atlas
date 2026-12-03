/**
 * 地図の実物を使わず、`project` だけを持つ偽の地図を `mapRef` に渡して、フックの振る舞いを見る。
 * 偽の地図の `project` は経度と緯度に `offset` を足した値を画面の位置（px）にするので、テストは `offset` で地図の移動を表せる。
 */

import { act, renderHook } from "@testing-library/react";
import type { MapLayerMouseEvent, MapRef } from "react-map-gl/maplibre";
import { beforeEach, describe, expect, it } from "vitest";
import { useTapParticles } from "@/components/map/use-tap-particles";

let offset = 0;

const mapRef = {
  current: {
    project: ([x, y]: [number, number]) => ({ x: x + offset, y: y + offset }),
  } as unknown as MapRef,
};

/** 画面の位置 (`x`, `y`) にある `seriesId` の代表点へ、マウスで当たったクリックのイベントを作る。 */
function clickOn(seriesId: string, x: number, y: number): MapLayerMouseEvent {
  return {
    point: { x, y },
    features: [
      {
        properties: { seriesId },
        geometry: { type: "Point", coordinates: [x, y] },
      },
    ],
  } as unknown as MapLayerMouseEvent;
}

beforeEach(() => {
  offset = 0;
});

describe("useTapParticles", () => {
  it("クリックが当たった点のうち、選んだシリーズの点の画面上の位置から粒を飛ばす", () => {
    const { result } = renderHook(() => useTapParticles({ mapRef }));

    act(() => {
      result.current.scatterAt(clickOn("sparta", 120, 80), "sparta");
    });

    expect(result.current.view?.anchor).toEqual({ x: 120, y: 80 });
  });

  it("選んだシリーズの点がクリックに当たっていなければ、粒を飛ばさない", () => {
    const { result } = renderHook(() => useTapParticles({ mapRef }));

    act(() => {
      result.current.scatterAt(clickOn("sparta", 120, 80), "athens");
    });

    expect(result.current.view).toBeNull();
  });

  it("同じ点を続けて押すと、粒を飛ばし直すために id を変える", () => {
    const { result } = renderHook(() => useTapParticles({ mapRef }));

    act(() => {
      result.current.scatterAt(clickOn("sparta", 120, 80), "sparta");
    });

    const first = result.current.view?.id;

    act(() => {
      result.current.scatterAt(clickOn("sparta", 120, 80), "sparta");
    });

    expect(result.current.view?.id).not.toBe(first);
  });

  it("地図が動くと、粒を飛ばしている点の画面上の位置を取り直す", () => {
    const { result } = renderHook(() => useTapParticles({ mapRef }));

    act(() => {
      result.current.scatterAt(clickOn("sparta", 120, 80), "sparta");
    });

    offset = 10;
    act(() => {
      result.current.updateAnchor();
    });

    expect(result.current.view?.anchor).toEqual({ x: 130, y: 90 });
  });

  it("clear を呼ぶと、粒を飛ばしていない状態に戻る", () => {
    const { result } = renderHook(() => useTapParticles({ mapRef }));

    act(() => {
      result.current.scatterAt(clickOn("sparta", 120, 80), "sparta");
    });
    act(() => {
      result.current.clear();
    });

    expect(result.current.view).toBeNull();
  });
});
