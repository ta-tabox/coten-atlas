/**
 * デスクトップの幅の era スライダーの見出しに選択中のシリーズの題名を描く部品（`EraSliderSelectionTitle`）の単体テストを置く。
 * 渡した題名をそのまま描くことと、ブラウザのツールチップを出す `title` 属性を持たないことを検証する。
 *
 * 末尾の省略そのものは CSS の `truncate` が行い、jsdom はレイアウトを持たないので、ここには書かない。
 * 全文を示すツールチップの出し入れは `Tooltip.test.tsx` が検証するので、ここには書かない。
 * 選択の有無で見出しにこの部品を置くかは `DesktopEraSlider.test.tsx` が検証するので、ここには書かない。
 */

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import EraSliderSelectionTitle from "@/components/era-slider/EraSliderSelectionTitle";

describe("EraSliderSelectionTitle", () => {
  it("題名を、title 属性を付けずに出す", () => {
    const { container } = render(
      <EraSliderSelectionTitle title="ヘレン・ケラーとアン・サリヴァン" />,
    );

    expect(screen.getByText("ヘレン・ケラーとアン・サリヴァン")).toBeVisible();
    expect(container.querySelector("[title]")).toBeNull();
  });
});
