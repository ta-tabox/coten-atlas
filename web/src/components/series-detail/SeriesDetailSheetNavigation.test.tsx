/**
 * スマホの幅のシートに置いた詳細の上端の操作の行の部品（`SeriesDetailSheetNavigation`）の単体テストを置く。
 * 「← 一覧へ」の押下が受け取った関数へ渡ることと、押下を受けたかで波を出すかが決まることを検証する。
 *
 * 選択を解除するのを波が見える間だけ待たせることと、押下でシートの段と選択がどう変わるかは `MapCanvas.test.tsx` が検証するので、ここには書かない。
 */

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import SeriesDetailSheetNavigation from "@/components/series-detail/SeriesDetailSheetNavigation";

afterEach(cleanup);

describe("SeriesDetailSheetNavigation", () => {
  it("「一覧へ」を押すと onBackToList を呼び、押下を受けたら波を出す", () => {
    const onBackToList = vi.fn(() => true);
    const { container } = render(
      <SeriesDetailSheetNavigation onBackToList={onBackToList} />,
    );

    fireEvent.click(screen.getByRole("button", { name: "一覧へ" }));

    expect(onBackToList).toHaveBeenCalledOnce();
    expect(container.querySelector("[data-press-ripple]")).not.toBeNull();
  });

  it("onBackToList が押下を受けなければ、波を出さない", () => {
    const { container } = render(
      <SeriesDetailSheetNavigation onBackToList={() => false} />,
    );

    fireEvent.click(screen.getByRole("button", { name: "一覧へ" }));

    expect(container.querySelector("[data-press-ripple]")).toBeNull();
  });
});
