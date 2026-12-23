/**
 * 選択中のシリーズを変えながらフックを描画し直し、返す選択の変化を見る。
 */

import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useSelectionChange } from "@/components/map/motion/use-selection-change";
import type { MapLocusCollection } from "@/lib/map/loci";
import { ANCHOR_UNLOCATED, type Series } from "@/lib/schema/series";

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
function renderChange(selectedSeries: Series | null) {
  return renderHook(
    (props) =>
      useSelectionChange({
        loci: LOCI,
        selectedSeries: props,
        pressedLongitude: null,
      }),
    { initialProps: selectedSeries },
  );
}

describe("useSelectionChange", () => {
  it("最初の描画では、選択が変わっていないので null を返す", () => {
    const { result } = renderChange(SPARTA);

    expect(result.current).toBeNull();
  });

  it("選択が変わると、選んだシリーズと代表点を返す", () => {
    const { result, rerender } = renderChange(null);

    rerender(SPARTA);

    expect(result.current).toEqual({
      id: 1,
      selectedSeriesId: "sparta",
      previousSeriesId: null,
      selectedAnchorCoordinates: [22.43, 37.08],
      pressedLongitude: null,
    });
  });

  it("選択が移ると、id を増やし、直前のシリーズを previousSeriesId に持つ", () => {
    const { result, rerender } = renderChange(null);

    rerender(SPARTA);
    rerender(ATHENS);

    expect(result.current).toMatchObject({
      id: 2,
      selectedSeriesId: "athens",
      previousSeriesId: "sparta",
    });
  });

  it("選択を外すと、外したシリーズを previousSeriesId に持ち、代表点を null にする", () => {
    const { result, rerender } = renderChange(SPARTA);

    rerender(null);

    expect(result.current).toMatchObject({
      selectedSeriesId: null,
      previousSeriesId: "sparta",
      selectedAnchorCoordinates: null,
      pressedLongitude: null,
    });
  });

  it("代表点の無いシリーズを選ぶと、代表点を null にする", () => {
    const { result, rerender } = renderChange(null);

    rerender(ATHENS);

    expect(result.current).toMatchObject({
      selectedSeriesId: "athens",
      selectedAnchorCoordinates: null,
      pressedLongitude: null,
    });
  });
});
