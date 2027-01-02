/**
 * 検証するのは、選択・横断テーマのモード・一覧パネルの開閉・絞り込みから、どの部品を出すかと、部品の操作をどの関数へ返すかである。
 * どの props を渡すかを決める配線は `MapCanvas.test.tsx` が検証する。
 */

import { fireEvent, render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  ERA_SLIDER_VALUES,
  getDetailValues,
  LIST_VALUES,
} from "@/components/map/__fixtures__/layout-values";
import { OKANE, SPARTA } from "@/components/map/__fixtures__/map-catalog";
import DesktopMapOverlays from "@/components/map/DesktopMapOverlays";
import {
  ANCHOR_UNLOCATED,
  type Series,
  TIME_RANGE_UNTIMED,
} from "@/lib/schema/series";

type OverlaysProps = ComponentProps<typeof DesktopMapOverlays>;

/** 選択が無く一覧パネルを開いているときの props に `props` を上書きした、重ねる部品を返す。 */
function toOverlays(props: Partial<OverlaysProps>) {
  return (
    <DesktopMapOverlays
      list={LIST_VALUES}
      isPanelOpen={true}
      onPanelOpenChange={() => {}}
      onCrossThemeOpenChange={() => {}}
      eraSliderValues={ERA_SLIDER_VALUES}
      viewPadding={{ top: 0, left: 0, right: 0, bottom: 0 }}
      detail={null}
      highlight={{ seriesId: null, onChange: () => {} }}
      isDetailCardOpen={true}
      onDetailCardOpenChange={() => {}}
      onSelect={() => {}}
      onDeselect={() => true}
      onTagsClear={() => true}
      {...props}
    />
  );
}

/** 横断テーマのモードか（`isCrossThemeOpen`）と選択中のシリーズ（`selectedSeries`）から、一覧と詳細の props を作る。 */
function getSelectionProps(
  isCrossThemeOpen: boolean,
  selectedSeries: Series,
): Partial<OverlaysProps> {
  return {
    list: {
      ...LIST_VALUES,
      isCrossThemeOpen,
      selectedSeriesId: selectedSeries.id,
    },
    detail: getDetailValues(selectedSeries),
  };
}

/** 地図の上に重ねる「絞り込みを解除」のボタンの枠を返す。 */
function clearButtonFrame(): HTMLElement | null {
  return document.querySelector('[data-tag-filter-clear="backdrop"]');
}

describe("DesktopMapOverlays の一覧パネル", () => {
  it("地図のシリーズを選ぶと、一覧パネルに同じ時代の年表を出す", () => {
    render(toOverlays(getSelectionProps(false, SPARTA)));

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
      render(toOverlays(getSelectionProps(true, series)));

      expect(
        screen.queryByRole("region", { name: "同じ時代のシリーズ" }),
      ).toBeNull();
      expect(screen.getByRole("region", { name: "横断テーマ" })).toBeVisible();
    },
  );
});

describe("DesktopMapOverlays の詳細カード", () => {
  it("選択が無いうちは詳細カードを置かない", () => {
    render(toOverlays({ detail: null }));

    expect(screen.queryByRole("button", { name: "詳細を閉じる" })).toBeNull();
    expect(screen.queryByRole("button", { name: "詳細を開く" })).toBeNull();
  });

  it("閉じるボタンで閉じる側を返し、閉じている間は「詳細を開く」のボタンで開く側を返す", () => {
    const onDetailCardOpenChange = vi.fn();
    const selection = getSelectionProps(false, SPARTA);
    const { unmount } = render(
      toOverlays({ ...selection, onDetailCardOpenChange }),
    );

    fireEvent.click(screen.getByRole("button", { name: "詳細を閉じる" }));
    expect(onDetailCardOpenChange).toHaveBeenLastCalledWith(false);
    unmount();

    render(
      toOverlays({
        ...selection,
        isDetailCardOpen: false,
        onDetailCardOpenChange,
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: "詳細を開く" }));
    expect(onDetailCardOpenChange).toHaveBeenLastCalledWith(true);
  });

  it("詳細カードで関連するシリーズを押すと、そのシリーズの id を返す", () => {
    vi.useFakeTimers();
    const onSelect = vi.fn();

    render(
      toOverlays({
        ...getSelectionProps(false, SPARTA),
        detail: {
          ...getDetailValues(SPARTA),
          relatedSeries: [{ series: OKANE, sharedTags: ["経済"] }],
        },
        onSelect,
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: /お金の歴史/ }));

    expect(onSelect).toHaveBeenCalledExactlyOnceWith(OKANE.id);
    vi.useRealTimers();
  });
});

describe("DesktopMapOverlays の絞り込みを解除するボタン", () => {
  const FILTERED_LIST = { ...LIST_VALUES, selectedTags: ["集団"] };

  it.each<{ name: string; props: Partial<OverlaysProps>; isShown: string }>([
    {
      name: "絞り込まずに一覧パネルを閉じている間は出さない",
      props: { isPanelOpen: false },
      isShown: "false",
    },
    {
      name: "絞り込んだまま一覧パネルを閉じている間は出す",
      props: { isPanelOpen: false, list: FILTERED_LIST },
      isShown: "true",
    },
    {
      name: "絞り込んでいても一覧パネルを開いている間は出さない",
      props: { isPanelOpen: true, list: FILTERED_LIST },
      isShown: "false",
    },
    {
      name: "絞り込んだまま一覧パネルを閉じていても、選択中は出さない",
      props: {
        isPanelOpen: false,
        list: { ...FILTERED_LIST, selectedSeriesId: SPARTA.id },
        detail: getDetailValues(SPARTA),
      },
      isShown: "false",
    },
  ])("$name", ({ props, isShown }) => {
    render(toOverlays(props));

    expect(clearButtonFrame()).toHaveAttribute("data-open", isShown);
  });

  it("押すと、絞り込みを解除する処理を呼ぶ", () => {
    const onTagsClear = vi.fn(() => true);

    render(
      toOverlays({ isPanelOpen: false, list: FILTERED_LIST, onTagsClear }),
    );
    fireEvent.click(
      clearButtonFrame()?.querySelector("button") as HTMLButtonElement,
    );

    expect(onTagsClear).toHaveBeenCalledOnce();
  });
});

describe("DesktopMapOverlays の era スライダー", () => {
  it("選択中は選択したシリーズの題名と「選択を解除」のボタンを添え、押すと選択を外す処理を呼ぶ", () => {
    const onDeselect = vi.fn(() => true);
    const { rerender } = render(toOverlays({ onDeselect }));

    expect(screen.queryByRole("button", { name: "選択を解除" })).toBeNull();

    // 年表のカードにも「選択を解除」があるので、年表を出さない時期なしのシリーズを選ぶ。
    rerender(
      toOverlays({
        ...getSelectionProps(false, {
          ...SPARTA,
          timeRange: TIME_RANGE_UNTIMED,
        }),
        onDeselect,
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: "選択を解除" }));

    expect(onDeselect).toHaveBeenCalledOnce();
  });

  it("横断テーマのモードの間は、era スライダーの代わりに対象外の知らせを置き、モードから出ると era スライダーへ戻す", () => {
    const { rerender } = render(
      toOverlays({ list: { ...LIST_VALUES, isCrossThemeOpen: true } }),
    );

    expect(screen.queryByRole("slider")).toBeNull();
    expect(screen.getByText("横断テーマを表示中")).toBeVisible();

    rerender(toOverlays({ list: LIST_VALUES }));

    expect(screen.getByRole("slider")).toBeVisible();
    expect(screen.queryByText("横断テーマを表示中")).toBeNull();
  });
});

describe("DesktopMapOverlays のパネルを閉じるボタン", () => {
  it.each([
    { name: "モードの外では", isCrossThemeOpen: false, count: 1 },
    { name: "横断テーマのモードの間は", isCrossThemeOpen: true, count: 0 },
  ])(
    "$name、一覧パネルと詳細カードに閉じるボタンを $count 個ずつ出す",
    ({ isCrossThemeOpen, count }) => {
      render(toOverlays(getSelectionProps(isCrossThemeOpen, OKANE)));

      for (const name of ["一覧を閉じる", "詳細を閉じる"]) {
        expect(screen.queryAllByRole("button", { name })).toHaveLength(count);
      }
    },
  );
});
