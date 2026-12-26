/**
 * 検証するのは、どのシリーズを選んだときに一覧パネルを同じ時代の年表に替えるかである。
 * どの props を渡すかを決める配線は `MapCanvas.test.tsx` が検証する。
 */

import { render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { describe, expect, it } from "vitest";
import DesktopMapOverlays from "@/components/map/DesktopMapOverlays";
import {
  ANCHOR_UNLOCATED,
  type Series,
  TIME_RANGE_UNTIMED,
} from "@/lib/schema/series";

const SPARTA: Series = {
  id: "sparta",
  title: "スパルタ",
  anchor: "sparta-city",
  timeRange: { start: -900, end: -200 },
  region: "ヨーロッパ",
  season: 2,
  links: {},
  tags: ["集団"],
};

/** `series` を選んだときに `DesktopMapOverlays` へ渡す詳細の値を、同じ時代のシリーズを空にして返す。 */
function getDetail(
  series: Series,
): ComponentProps<typeof DesktopMapOverlays>["detail"] {
  return {
    series,
    placeName: null,
    episodes: { kind: "loading" },
    relatedSeries: [],
    contemporarySeries: [],
    adjacentSeries: { before: null, after: null },
  };
}

/** 横断テーマのモードか（`isCrossThemeOpen`）と選択中のシリーズ（`selectedSeries`）を渡して、重ねる部品を描く。 */
function renderOverlays(
  isCrossThemeOpen: boolean,
  selectedSeries: Series,
): void {
  render(
    <DesktopMapOverlays
      list={{
        seriesOnMap: [],
        crossThemeSeries: [],
        isCrossThemeOpen,
        selectedSeriesId: selectedSeries.id,
        tags: [],
        selectedTags: [],
        onSelectedTagsChange: () => {},
        isTagFilterOpen: false,
        onTagFilterOpenChange: () => {},
      }}
      isPanelOpen={true}
      onPanelOpenChange={() => {}}
      onCrossThemeOpenChange={() => {}}
      eraSliderValues={{
        eras: [{ id: "ancient", label: "古代", start: -800, end: 550 }],
        presentEnd: 2026,
        position: 0.5,
        onPositionChange: () => {},
        lockedWindow: null,
      }}
      viewPadding={{ top: 0, left: 0, right: 0, bottom: 0 }}
      detail={getDetail(selectedSeries)}
      isDetailCardOpen={true}
      onDetailCardOpenChange={() => {}}
      onSelect={() => {}}
      onDeselect={() => true}
      onTagsClear={() => true}
    />,
  );
}

describe("DesktopMapOverlays", () => {
  it("地図のシリーズを選ぶと、一覧パネルに同じ時代の年表を出す", () => {
    renderOverlays(false, SPARTA);

    expect(
      screen.getByRole("region", { name: "同じ時代のシリーズ" }),
    ).toBeVisible();
  });

  it.each<{ name: string; series: Series }>([
    {
      name: "時期を持つシリーズ",
      series: { ...SPARTA, anchor: ANCHOR_UNLOCATED },
    },
    {
      name: "時期なしのシリーズ",
      series: {
        ...SPARTA,
        anchor: ANCHOR_UNLOCATED,
        timeRange: TIME_RANGE_UNTIMED,
      },
    },
  ])(
    "横断テーマのモードで$name を選んでも、一覧パネルを年表に替えない",
    ({ series }) => {
      renderOverlays(true, series);

      expect(
        screen.queryByRole("region", { name: "同じ時代のシリーズ" }),
      ).toBeNull();
      expect(screen.getByRole("region", { name: "横断テーマ" })).toBeVisible();
    },
  );
});
