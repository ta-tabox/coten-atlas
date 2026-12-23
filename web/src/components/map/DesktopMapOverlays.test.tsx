/**
 * 検証するのは、横断テーマのモードの切り替えで、画面の下の帯の era スライダーと対象外の知らせがいつ入れ替わるかである。
 * どの props を渡すかを決める配線は `MapCanvas.test.tsx` が検証する。
 */

import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import DesktopMapOverlays from "@/components/map/DesktopMapOverlays";

afterEach(() => {
  vi.unstubAllGlobals();
});

/** 横断テーマのモードか（`isCrossThemeOpen`）を渡して重ねる部品を描き、モードを切り替える関数を返す。 */
function renderOverlays(isCrossThemeOpen: boolean) {
  const overlays = (isOpen: boolean) => (
    <DesktopMapOverlays
      list={{
        seriesOnMap: [],
        crossThemeSeries: [],
        isCrossThemeOpen: isOpen,
        selectedSeriesId: null,
        tags: [],
        selectedTags: [],
        onSelectedTagsChange: () => {},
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
      detail={null}
      isDetailCardOpen={true}
      onDetailCardOpenChange={() => {}}
      onSelect={() => {}}
      onDeselect={() => true}
    />
  );
  const { rerender } = render(overlays(isCrossThemeOpen));

  return (isOpen: boolean) => rerender(overlays(isOpen));
}

/** 画面の下の帯に出す、対象外の知らせの見出しを返し、無ければ null を返す。 */
function queryNotice(): HTMLElement | null {
  return screen.queryByText("横断テーマを表示中");
}

/** `element` を囲む、フェードで入れ替わる枠の消える動きを終える。 */
function finishFade(element: HTMLElement): void {
  const frame = element.closest("[inert]");

  if (frame === null) {
    throw new Error("消える途中の枠が無い");
  }

  fireEvent.animationEnd(frame);
}

describe("DesktopMapOverlays", () => {
  it("モードに入ると、era スライダーを消える動きが終わるまで描き、終わると対象外の知らせに入れ替える", () => {
    const changeMode = renderOverlays(false);
    const slider = screen.getByRole("slider");

    changeMode(true);

    expect(slider).toBeInTheDocument();
    expect(queryNotice()).toBeNull();

    finishFade(slider);

    expect(slider).not.toBeInTheDocument();
    expect(queryNotice()).toBeInTheDocument();
  });

  it("モードから出ると、対象外の知らせを消える動きが終わるまで描き、終わると era スライダーに入れ替える", () => {
    const changeMode = renderOverlays(true);

    changeMode(false);

    const notice = screen.getByText("横断テーマを表示中");

    expect(screen.queryByRole("slider")).toBeNull();

    finishFade(notice);

    expect(queryNotice()).toBeNull();
    expect(screen.getByRole("slider")).toBeInTheDocument();
  });

  it("動きを減らす設定の端末では、モードに入るとすぐに対象外の知らせに入れ替える", () => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn((query: string) => ({ matches: query.includes("reduced-motion") })),
    );

    const changeMode = renderOverlays(false);

    changeMode(true);

    expect(screen.queryByRole("slider")).toBeNull();
    expect(queryNotice()).toBeInTheDocument();
  });
});
