/**
 * 検証するのは、隠すと操作から外すことと、中身が null になっても最後の中身を描き続けることと、中のシートへ出しているかと下げているかを伝えることである。
 */

import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import SheetSwap, {
  useIsSheetShown,
  useSheetSwapHeight,
} from "@/components/bottom-sheet/SheetSwap";

/** 囲んでいる `SheetSwap` が出しているかを文字で描く部品。 */
function ShownStateText({ name }: { name: string }) {
  return <p>{`${name}: ${useIsSheetShown() ? "出す" : "隠す"}`}</p>;
}

/** 囲んでいる `SheetSwap` が中のシートへ渡す高さを文字で描き、渡さなければ「段の高さ」と描く部品。 */
function SwapHeightText() {
  return <p>{useSheetSwapHeight() ?? "段の高さ"}</p>;
}

/** 次のフレームまで待つ。 */
async function nextFrame(): Promise<void> {
  await act(
    () =>
      new Promise<void>((resolve) => requestAnimationFrame(() => resolve())),
  );
}

/** `SheetSwap` の枠の要素を返す。 */
function swapFrame(text: RegExp): HTMLElement {
  const frame = screen
    .getByText(text)
    .closest<HTMLElement>("[data-sheet-swap]");

  if (frame === null) {
    throw new Error("枠が無い");
  }

  return frame;
}

describe("SheetSwap", () => {
  it("出すときは枠を in にし、中のシートへ出していると伝える", () => {
    render(
      <SheetSwap isShown={true} motion="fade">
        <ShownStateText name="一覧" />
      </SheetSwap>,
    );

    expect(swapFrame(/一覧/)).toHaveAttribute("data-sheet-swap", "in");
    expect(screen.getByText("一覧: 出す")).toBeInTheDocument();
  });

  it("隠すときは枠を out にして操作から外し、中のシートへ隠していると伝える", () => {
    render(
      <SheetSwap isShown={false} motion="fade">
        <ShownStateText name="一覧" />
      </SheetSwap>,
    );

    expect(swapFrame(/一覧/)).toHaveAttribute("data-sheet-swap", "out");
    expect(swapFrame(/一覧/)).toHaveAttribute("inert");
    expect(screen.getByText("一覧: 隠す")).toBeInTheDocument();
  });

  it("中身が null になっても、下へ戻る間に消えないよう、最後に受け取った中身を描く", () => {
    const { rerender } = render(
      <SheetSwap isShown={true} motion="fade">
        <p>スパルタ</p>
      </SheetSwap>,
    );

    rerender(
      <SheetSwap isShown={false} motion="fade">
        {null}
      </SheetSwap>,
    );

    expect(screen.getByText("スパルタ")).toBeInTheDocument();
  });

  it("別の中身を受け取ると、前の中身を描き替える", () => {
    const { rerender } = render(
      <SheetSwap isShown={true} motion="fade">
        <p>スパルタ</p>
      </SheetSwap>,
    );

    rerender(
      <SheetSwap isShown={true} motion="fade">
        <p>アテネ</p>
      </SheetSwap>,
    );

    expect(screen.getByText("アテネ")).toBeInTheDocument();
    expect(screen.queryByText("スパルタ")).toBeNull();
  });

  it("上に重ねるシートは、出すと決めた描画では前のシートの高さで描き、次のフレームで段の高さへ動かす", async () => {
    render(
      <SheetSwap isShown={true} motion="rise">
        <SwapHeightText />
      </SheetSwap>,
    );

    expect(screen.getByText("var(--sheet-height, 0px)")).toBeInTheDocument();
    expect(swapFrame(/sheet-height/)).toHaveAttribute(
      "data-sheet-swap-phase",
      "parked",
    );

    await nextFrame();

    expect(screen.getByText("段の高さ")).toBeInTheDocument();
    expect(swapFrame(/段の高さ/)).toHaveAttribute(
      "data-sheet-swap-phase",
      "rising",
    );
  });

  it("上に重ねるシートは、隠すとすぐに高さ 0 へ縮め、縮めきると前のシートの高さで待つ", async () => {
    const { rerender } = render(
      <SheetSwap isShown={true} motion="rise">
        <SwapHeightText />
      </SheetSwap>,
    );

    await nextFrame();
    rerender(
      <SheetSwap isShown={false} motion="rise">
        <SwapHeightText />
      </SheetSwap>,
    );

    expect(screen.getByText("0px")).toBeInTheDocument();

    fireEvent.transitionEnd(swapFrame(/0px/), { propertyName: "height" });

    expect(screen.getByText("var(--sheet-height, 0px)")).toBeInTheDocument();
  });

  it("下に置くシートは、隠しても下げず、高さを残したまま透明にする", () => {
    render(
      <SheetSwap isShown={false} motion="fade">
        <SwapHeightText />
      </SheetSwap>,
    );

    expect(screen.getByText("段の高さ")).toBeInTheDocument();
    expect(swapFrame(/段の高さ/)).toHaveAttribute(
      "data-sheet-swap-motion",
      "fade",
    );
  });

  it("上に重ねるシートは、上げてから高さの動きが終わるまでを上がる途中とし、終わると段の高さに留める", async () => {
    render(
      <SheetSwap isShown={true} motion="rise">
        <SwapHeightText />
      </SheetSwap>,
    );

    await nextFrame();

    expect(swapFrame(/段の高さ/)).toHaveAttribute(
      "data-sheet-swap-phase",
      "rising",
    );

    fireEvent.transitionEnd(swapFrame(/段の高さ/), { propertyName: "height" });

    expect(swapFrame(/段の高さ/)).toHaveAttribute(
      "data-sheet-swap-phase",
      "raised",
    );
  });

  it("動きを減らす設定では、上に重ねるシートを隠すと、縮める動きを待たずに前のシートの高さで待つ", async () => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({ matches: true })),
    );

    const { rerender } = render(
      <SheetSwap isShown={true} motion="rise">
        <SwapHeightText />
      </SheetSwap>,
    );

    await nextFrame();
    rerender(
      <SheetSwap isShown={false} motion="rise">
        <SwapHeightText />
      </SheetSwap>,
    );

    expect(screen.getByText("var(--sheet-height, 0px)")).toBeInTheDocument();

    vi.unstubAllGlobals();
  });
});
