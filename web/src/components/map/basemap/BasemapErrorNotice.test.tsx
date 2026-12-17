import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import BasemapErrorNotice from "@/components/map/basemap/BasemapErrorNotice";

describe("BasemapErrorNotice", () => {
  it("地図を表示できなかったことを、知らせとして読み上げられる形で出す", () => {
    render(<BasemapErrorNotice onReload={() => {}} />);

    expect(screen.getByRole("alert")).toHaveTextContent(
      "地図を表示できませんでした。",
    );
  });

  it("再読み込みのボタンを押すと、渡した処理を呼ぶ", () => {
    const onReload = vi.fn();

    render(<BasemapErrorNotice onReload={onReload} />);
    fireEvent.click(screen.getByRole("button", { name: "再読み込み" }));

    expect(onReload).toHaveBeenCalledOnce();
  });
});
