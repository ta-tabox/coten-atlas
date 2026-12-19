/**
 * スマホの幅のシートに置いた詳細の上端の操作の行の部品（`SeriesDetailSheetNavigation`）の単体テストを置く。
 * 「← 一覧へ」「年表で見る」と下向きの閉じるボタンの押下が受け取った関数へ渡ることと、「年表で見る」を era スライダーを隠しているときだけ出すことと、「← 一覧へ」の押下を受けたかで波を出すかが決まることを検証する。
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
      <SeriesDetailSheetNavigation
        onBackToList={onBackToList}
        hasRestoreEraSliderButton={false}
        onShowEraSlider={vi.fn()}
        onCollapse={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "一覧へ" }));

    expect(onBackToList).toHaveBeenCalledOnce();
    expect(container.querySelector("[data-press-ripple]")).not.toBeNull();
  });

  it("onBackToList が押下を受けなければ、波を出さない", () => {
    const { container } = render(
      <SeriesDetailSheetNavigation
        onBackToList={() => false}
        hasRestoreEraSliderButton={false}
        onShowEraSlider={vi.fn()}
        onCollapse={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "一覧へ" }));

    expect(container.querySelector("[data-press-ripple]")).toBeNull();
  });

  it("出すと渡されたときだけ「年表で見る」を出し、押すと出し直す操作を呼ぶ", () => {
    const onShowEraSlider = vi.fn();
    const { rerender } = render(
      <SeriesDetailSheetNavigation
        onBackToList={() => true}
        hasRestoreEraSliderButton={false}
        onShowEraSlider={vi.fn()}
        onCollapse={vi.fn()}
      />,
    );

    expect(screen.queryByRole("button", { name: "年表で見る" })).toBeNull();

    rerender(
      <SeriesDetailSheetNavigation
        onBackToList={() => true}
        hasRestoreEraSliderButton={true}
        onShowEraSlider={onShowEraSlider}
        onCollapse={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "年表で見る" }));

    expect(onShowEraSlider).toHaveBeenCalledOnce();
  });

  it("下向きの閉じるボタンを押すと onCollapse を呼ぶ", () => {
    const onCollapse = vi.fn();
    render(
      <SeriesDetailSheetNavigation
        onBackToList={() => true}
        hasRestoreEraSliderButton={false}
        onShowEraSlider={vi.fn()}
        onCollapse={onCollapse}
      />,
    );
    const close = screen.getByRole("button", { name: "詳細を閉じる" });

    fireEvent.click(close);

    expect(close).toHaveAttribute("data-collapse-direction", "down");
    expect(onCollapse).toHaveBeenCalledOnce();
  });
});
