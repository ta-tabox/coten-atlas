/**
 * デスクトップの幅の era スライダーの見出しに選択中のシリーズの題名を描く部品（`EraSliderSelectionTitle`）の単体テストを置く。
 * 渡した題名をそのまま描くことと、題名が見出しに収まらず末尾が省略されたときに全文を読めるよう `title` 属性に残すことを検証する。
 *
 * 末尾の省略そのものは CSS の `truncate` が行い、jsdom はレイアウトを持たないので、ここには書かない。
 * 選択の有無で見出しにこの部品を置くかは `DesktopEraSlider.test.tsx` が検証するので、ここには書かない。
 */

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import EraSliderSelectionTitle from "@/components/era-slider/EraSliderSelectionTitle";

afterEach(cleanup);

describe("EraSliderSelectionTitle", () => {
  it("題名を出し、全文を title 属性に残す", () => {
    render(
      <EraSliderSelectionTitle title="ヘレン・ケラーとアン・サリヴァン" />,
    );

    expect(
      screen.getByTitle("ヘレン・ケラーとアン・サリヴァン"),
    ).toHaveTextContent("ヘレン・ケラーとアン・サリヴァン");
  });
});
