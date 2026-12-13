/**
 * 検証するのは、題名と期間の表示と、省略されたときに全文を読める `title` 属性である。
 */

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import EraSliderSelectionTitle from "@/components/era-slider/EraSliderSelectionTitle";

afterEach(cleanup);

describe("EraSliderSelectionTitle", () => {
  it("題名と期間を出し、題名の全文を title 属性に残す", () => {
    render(
      <EraSliderSelectionTitle
        title="ヘレン・ケラーとアン・サリヴァン"
        years="1866年〜1968年"
      />,
    );

    expect(
      screen.getByTitle("ヘレン・ケラーとアン・サリヴァン"),
    ).toHaveTextContent("ヘレン・ケラーとアン・サリヴァン");
    expect(screen.getByText("1866年〜1968年")).toBeInTheDocument();
  });
});
