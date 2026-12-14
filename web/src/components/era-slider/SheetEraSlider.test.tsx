/**
 * スマホの幅のシートに置く era スライダーの部品（`SheetEraSlider`）の単体テストを置く。
 * 選択の有無で、見出しに年の範囲と「表示中」を置くか、「歴史上の位置」だけを置くかを検証する。
 *
 * スライダーの本体（トラック・つまみ・拡大・帯の下の年）は `EraSlider.test.tsx` が検証するので、ここには書かない。
 * 選択中の題名と選択の解除は `SeriesDetailSheetNavigation.test.tsx` と `MapCanvas.test.tsx` が検証するので、ここには書かない。
 */

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import SheetEraSlider from "@/components/era-slider/SheetEraSlider";
import { ERA_END_PRESENT, type EraList } from "@/lib/schema/era";

const ERAS: EraList = [
  { id: "ancient", label: "古代", start: -800, end: 550 },
  { id: "modern", label: "近代", start: 550, end: ERA_END_PRESENT },
];

/** 選択中か（`isSelected`）を渡して SheetEraSlider を描く。 */
function renderWith(isSelected: boolean): void {
  render(
    <SheetEraSlider
      eras={ERAS}
      presentEnd={2026}
      position={0.5}
      onPositionChange={() => {}}
      lockedWindow={isSelected ? { start: -900, end: -200 } : null}
      onClose={null}
      isSelected={isSelected}
    />,
  );
}

describe("SheetEraSlider", () => {
  it("選択が無ければ、見出しに「表示中」を置き、「歴史上の位置」を置かない", () => {
    renderWith(false);

    expect(screen.getByText("表示中")).toBeInTheDocument();
    expect(screen.queryByText("歴史上の位置")).toBeNull();
  });

  it("選択中は、見出しに「歴史上の位置」を置き、「表示中」も「選択を解除」も置かない", () => {
    renderWith(true);

    expect(screen.getByText("歴史上の位置")).toBeInTheDocument();
    expect(screen.queryByText("表示中")).toBeNull();
    expect(screen.queryByRole("button", { name: "選択を解除" })).toBeNull();
  });
});
