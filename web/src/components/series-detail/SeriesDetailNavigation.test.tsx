/**
 * 検証するのは、各ボタンの押下が受け取った関数へ渡ることと、「年表で見る」の出し分けと、「一覧へ」の押下を受けたかで波を出すかが決まることである。
 * 選択を解除するのを待たせる時間は `MapCanvas.test.tsx` が検証する。
 */

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import SeriesDetailNavigation from "@/components/series-detail/SeriesDetailNavigation";

afterEach(cleanup);

describe("SeriesDetailNavigation", () => {
  it("「一覧へ」を押すと onBackToList を呼び、押下を受けたら波を出す", () => {
    const onBackToList = vi.fn(() => true);
    const { container } = render(
      <SeriesDetailNavigation
        onBackToList={onBackToList}
        isEraSliderShown={true}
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
      <SeriesDetailNavigation
        onBackToList={() => false}
        isEraSliderShown={true}
        onShowEraSlider={vi.fn()}
        onCollapse={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "一覧へ" }));

    expect(container.querySelector("[data-press-ripple]")).toBeNull();
  });

  it("era スライダーを隠しているときだけ「年表で見る」を出し、押すと出し直す操作を呼ぶ", () => {
    const onShowEraSlider = vi.fn();
    const { rerender } = render(
      <SeriesDetailNavigation
        onBackToList={() => true}
        isEraSliderShown={true}
        onShowEraSlider={vi.fn()}
        onCollapse={vi.fn()}
      />,
    );

    expect(screen.queryByRole("button", { name: "年表で見る" })).toBeNull();

    rerender(
      <SeriesDetailNavigation
        onBackToList={() => true}
        isEraSliderShown={false}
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
      <SeriesDetailNavigation
        onBackToList={() => true}
        isEraSliderShown={true}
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
