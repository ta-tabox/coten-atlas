/**
 * 検証するのは、開閉の値が変わったときに、枠と開くボタンのどちらをいつ出すかである。
 * jsdom は CSS の動きを走らせないので、動きの終わりは `animationend` を送って知らせる。
 */

import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import CollapsiblePanel from "@/components/shared/CollapsiblePanel";

/** 開いたパネルを描き、開閉の値を渡して描き直す関数と、`onOpen` の呼び出しの記録を返す。 */
function renderPanel() {
  const onOpen = vi.fn();
  const panel = (isOpen: boolean) => (
    <CollapsiblePanel
      isOpen={isOpen}
      onOpen={onOpen}
      openLabel="開く"
      side="left"
      labelledBy="title"
      className=""
    >
      <h2 id="title">パネル</h2>
    </CollapsiblePanel>
  );
  const { rerender } = render(panel(true));

  return { onOpen, setIsOpen: (isOpen: boolean) => rerender(panel(isOpen)) };
}

/** 開いているか、閉じる動きの途中の枠を返し、閉じ終えていれば null を返す。 */
function queryFrame(): HTMLElement | null {
  return screen.queryByRole("complementary", { name: "パネル" });
}

describe("CollapsiblePanel", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("閉じると、縮む動きが終わるまで枠を操作できない形で残し、終わると開くボタンに替わる", () => {
    const { onOpen, setIsOpen } = renderPanel();

    setIsOpen(false);

    const frame = screen.getByRole("complementary");

    expect(frame).toHaveAttribute("inert");
    expect(screen.queryByRole("button", { name: "開く" })).toBeNull();

    fireEvent.animationEnd(frame);

    expect(queryFrame()).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "開く" }));

    expect(onOpen).toHaveBeenCalledOnce();
  });

  it("閉じて開き直しても、中身を作り直さない", () => {
    const { setIsOpen } = renderPanel();
    const content = screen.getByText("パネル");

    setIsOpen(false);
    fireEvent.animationEnd(screen.getByRole("complementary"));
    setIsOpen(true);

    expect(queryFrame()).toBeVisible();
    expect(screen.getByText("パネル")).toBe(content);
  });

  it("動きを減らす設定の端末では、閉じるとすぐに開くボタンに替わる", () => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({ matches: true })),
    );

    const { setIsOpen } = renderPanel();

    setIsOpen(false);

    expect(queryFrame()).toBeNull();
    expect(screen.getByRole("button", { name: "開く" })).toBeVisible();
  });
});
