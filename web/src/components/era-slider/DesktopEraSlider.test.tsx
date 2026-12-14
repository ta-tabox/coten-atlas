/**
 * デスクトップの幅の era スライダーの部品（`DesktopEraSlider`）の単体テストを置く。
 * 選択の有無で、見出しに年の範囲と「表示中」を置くか、選択中のシリーズの題名と「選択を解除」を置くかを検証する。
 *
 * スライダーの本体（トラック・つまみ・拡大・帯の下の年）は `EraSlider.test.tsx` が検証するので、ここには書かない。
 * 「選択を解除」の押下で選択が外れ、外すのを待たせることは `MapCanvas.test.tsx` が検証するので、ここには書かない。
 */

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import DesktopEraSlider from "@/components/era-slider/DesktopEraSlider";
import { ERA_END_PRESENT, type EraList } from "@/lib/schema/era";
import type { Series } from "@/lib/schema/series";

const ERAS: EraList = [
  { id: "ancient", label: "古代", start: -800, end: 550 },
  { id: "modern", label: "近代", start: 550, end: ERA_END_PRESENT },
];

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

/** `selectedSeries` を選んだ状態の DesktopEraSlider を描き、選択を解除する関数を返す。 */
function renderWith(selectedSeries: Series | null) {
  const onDeselect = vi.fn(() => true);

  render(
    <DesktopEraSlider
      eras={ERAS}
      presentEnd={2026}
      position={0.5}
      onPositionChange={() => {}}
      lockedWindow={selectedSeries === null ? null : { start: -900, end: -200 }}
      selectedSeries={selectedSeries}
      onDeselect={onDeselect}
    />,
  );

  return onDeselect;
}

describe("DesktopEraSlider", () => {
  it("選択が無ければ、見出しに「表示中」を置き、「選択を解除」を置かない", () => {
    renderWith(null);

    expect(screen.getByText("表示中")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "選択を解除" })).toBeNull();
  });

  it("選択中は、見出しに題名と「選択を解除」を置き、「表示中」を置かない", () => {
    renderWith(SPARTA);

    expect(screen.getByTitle("スパルタ")).toBeInTheDocument();
    expect(screen.queryByText("表示中")).toBeNull();
  });

  it("「選択を解除」を押すと onDeselect を呼ぶ", () => {
    const onDeselect = renderWith(SPARTA);

    fireEvent.click(screen.getByRole("button", { name: "選択を解除" }));

    expect(onDeselect).toHaveBeenCalledOnce();
  });
});
