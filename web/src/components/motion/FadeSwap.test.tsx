/**
 * 検証するのは、中身が替わったときに前の中身をいつまで描くかと、動かさずに入れ替える条件である。
 * jsdom は CSS の動きを走らせないので、動きの終わりは `animationend` のイベントで起こす。
 */

import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import FadeSwap from "@/components/motion/FadeSwap";

afterEach(() => {
  vi.unstubAllGlobals();
});

/** 端末を、動きを減らす設定にする。 */
function stubReducedMotion(): void {
  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => ({ matches: query.includes("reduced-motion") })),
  );
}

/** `contentKey` と `text` の中身を持つ枠を描き、別の中身に替える関数を返す。 */
function renderSwap(contentKey: string | null, text: string) {
  const swap = (key: string | null, content: string) => (
    <FadeSwap contentKey={key} data-testid="frame">
      <span>{content}</span>
    </FadeSwap>
  );
  const { rerender } = render(swap(contentKey, text));

  return (key: string | null, content: string) => rerender(swap(key, content));
}

describe("FadeSwap", () => {
  it("contentKey が変わると、消える動きが終わるまで前の中身を操作できない形で描き、終わると次の中身に入れ替える", () => {
    const changeContent = renderSwap("on-map", "前の中身");

    changeContent("cross-theme", "次の中身");

    expect(screen.getByText("前の中身")).toBeInTheDocument();
    expect(screen.queryByText("次の中身")).toBeNull();
    expect(screen.getByTestId("frame")).toHaveAttribute("inert");

    fireEvent.animationEnd(screen.getByTestId("frame"));

    expect(screen.queryByText("前の中身")).toBeNull();
    expect(screen.getByText("次の中身")).toBeInTheDocument();
    expect(screen.getByTestId("frame")).not.toHaveAttribute("inert");
  });

  it("消える途中で中身の要素の動きが終わっても、前の中身を描き続ける", () => {
    const changeContent = renderSwap("on-map", "前の中身");

    changeContent("cross-theme", "次の中身");
    fireEvent.animationEnd(screen.getByText("前の中身"));

    expect(screen.getByText("前の中身")).toBeInTheDocument();
  });

  it("contentKey が同じなら、変わった中身をすぐに描く", () => {
    const changeContent = renderSwap("on-map", "前の中身");

    changeContent("on-map", "変わった中身");

    expect(screen.getByText("変わった中身")).toBeInTheDocument();
  });

  it("消える途中で元の contentKey に戻すと、元の中身を操作できる形に戻す", () => {
    const changeContent = renderSwap("on-map", "前の中身");

    changeContent("cross-theme", "次の中身");
    changeContent("on-map", "元の中身");

    expect(screen.getByText("元の中身")).toBeInTheDocument();
    expect(screen.getByTestId("frame")).not.toHaveAttribute("inert");
  });

  it("contentKey が null から変わると中身をすぐに描き、null に変わると消える動きが終わるまで描く", () => {
    const changeContent = renderSwap(null, "覆い");

    expect(screen.queryByTestId("frame")).toBeNull();

    changeContent("cross-theme", "覆い");

    expect(screen.getByText("覆い")).toBeInTheDocument();

    changeContent(null, "覆い");

    expect(screen.getByText("覆い")).toBeInTheDocument();

    fireEvent.animationEnd(screen.getByTestId("frame"));

    expect(screen.queryByTestId("frame")).toBeNull();
  });

  it("動きを減らす設定の端末では、動きの終わりを待たずに次の中身に入れ替える", () => {
    stubReducedMotion();

    const changeContent = renderSwap("on-map", "前の中身");

    changeContent("cross-theme", "次の中身");

    expect(screen.queryByText("前の中身")).toBeNull();
    expect(screen.getByText("次の中身")).toBeInTheDocument();
  });

  it("非表示の祖先を持つ間は、動きの終わりを待たずに次の中身に入れ替える", () => {
    const changeContent = renderSwap("on-map", "前の中身");

    screen.getByTestId("frame").checkVisibility = () => false;
    changeContent("cross-theme", "次の中身");

    expect(screen.getByText("次の中身")).toBeInTheDocument();
  });
});
