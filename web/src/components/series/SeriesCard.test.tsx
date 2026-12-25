/**
 * シリーズ 1 件のカードの部品（`SeriesCard`）の単体テストを置く。
 * ブラウザのツールチップを出す `title` 属性を持たないことを検証する。
 *
 * カードに出す名前と下の行は `SeriesPanelItem.test.tsx`・`RelatedSeriesItem.test.tsx` が検証するので、ここには書かない。
 */

import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import SeriesCard from "@/components/series/SeriesCard";

it("名前を、title 属性を付けずに出す", () => {
  const { container } = render(
    <SeriesCard title="オスマン帝国" detail={null} onPress={vi.fn()} />,
  );

  expect(screen.getByRole("button", { name: "オスマン帝国" })).toBeVisible();
  expect(container.querySelector("[title]")).toBeNull();
});
