/**
 * 地図の実物を使わず、`isMoving`・`once`・`off` だけを持つ偽の地図を `mapRef` に渡して、選択の変化を返す時機を見る。
 * 偽の地図は `moving` が true の間だけ動いていると答え、`finishMove` で登録された `moveend` の関数を呼ぶ。
 */

import { act, renderHook } from "@testing-library/react";
import type { MapRef } from "react-map-gl/maplibre";
import { beforeEach, describe, expect, it } from "vitest";
import { useSettledSelection } from "@/components/map/use-settled-selection";
import type { MapLocusCollection } from "@/lib/map/loci";
import { ANCHOR_UNLOCATED, type Series } from "@/lib/schema/series";

let moving = false;
let moveEndListeners: (() => void)[] = [];

const mapRef = {
  current: {
    isMoving: () => moving,
    once: (_: string, listener: () => void) => {
      moveEndListeners.push(listener);
    },
    off: (_: string, listener: () => void) => {
      moveEndListeners = moveEndListeners.filter((added) => added !== listener);
    },
  } as unknown as MapRef,
};

/** 地図の移動を終え、登録された `moveend` の関数を呼ぶ。 */
function finishMove(): void {
  const listeners = moveEndListeners;

  moving = false;
  moveEndListeners = [];
  act(() => {
    listeners.forEach((listener) => {
      listener();
    });
  });
}

const SPARTA: Series = {
  id: "sparta",
  title: "スパルタ",
  season: 1,
  anchor: "sparta-city",
  timeRange: { start: -900, end: -200 },
  region: "ヨーロッパ",
  links: {},
  tags: [],
};

const ATHENS: Series = { ...SPARTA, id: "athens", anchor: ANCHOR_UNLOCATED };

const LOCI: MapLocusCollection = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      geometry: { type: "Point", coordinates: [22.43, 37.08] },
      properties: {
        id: "sparta-city",
        seriesId: "sparta",
        name: "スパルタ",
        timeStart: -900,
        timeEnd: -200,
      },
    },
  ],
};

/** `selectedSeries` を渡してフックを描画し、`rerender` で次の選択を渡せるようにする。 */
function renderSettled(selectedSeries: Series | null) {
  return renderHook(
    (props) =>
      useSettledSelection({ mapRef, loci: LOCI, selectedSeries: props }),
    { initialProps: selectedSeries },
  );
}

beforeEach(() => {
  moving = false;
  moveEndListeners = [];
});

describe("useSettledSelection", () => {
  it("最初の描画では、選択が変わっていないので null を返す", () => {
    const { result } = renderSettled(SPARTA);

    expect(result.current).toBeNull();
  });

  it("地図が動いていなければ、選択が変わるとすぐに、選んだシリーズと代表点を返す", () => {
    const { result, rerender } = renderSettled(null);

    rerender(SPARTA);

    expect(result.current).toEqual({
      id: 1,
      seriesId: "sparta",
      releasedSeriesId: null,
      coordinates: [22.43, 37.08],
    });
  });

  it("地図が動いている間に選択が変わると、移動が終わるまで返さない", () => {
    const { result, rerender } = renderSettled(null);

    moving = true;
    rerender(SPARTA);

    expect(result.current).toBeNull();

    finishMove();

    expect(result.current?.seriesId).toBe("sparta");
  });

  it("選択を外すと、外したシリーズを releasedSeriesId に持ち、代表点を null にする", () => {
    const { result, rerender } = renderSettled(SPARTA);

    rerender(null);

    expect(result.current).toMatchObject({
      seriesId: null,
      releasedSeriesId: "sparta",
      coordinates: null,
    });
  });

  it("代表点の無いシリーズを選ぶと、代表点を null にする", () => {
    const { result, rerender } = renderSettled(null);

    rerender(ATHENS);

    expect(result.current).toMatchObject({
      seriesId: "athens",
      coordinates: null,
    });
  });

  it("移動が終わる前に次の選択へ変わると、前の選択を返さず、次の選択だけを返す", () => {
    const { result, rerender } = renderSettled(null);

    moving = true;
    rerender(SPARTA);
    rerender(ATHENS);
    finishMove();

    expect(result.current).toMatchObject({ id: 1, seriesId: "athens" });
  });
});
