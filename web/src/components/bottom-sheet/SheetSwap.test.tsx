/**
 * 検証するのは、隠すと操作から外すことと、中身が null になっても最後の中身を描き続けることと、中のシートへ出しているかを伝えることである。
 */

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import SheetSwap, {
  useIsSheetShown,
} from "@/components/bottom-sheet/SheetSwap";

/** 囲んでいる `SheetSwap` が出しているかを文字で描く部品。 */
function ShownStateText({ name }: { name: string }) {
  return <p>{`${name}: ${useIsSheetShown() ? "出す" : "隠す"}`}</p>;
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
      <SheetSwap isShown={true}>
        <ShownStateText name="一覧" />
      </SheetSwap>,
    );

    expect(swapFrame(/一覧/)).toHaveAttribute("data-sheet-swap", "in");
    expect(screen.getByText("一覧: 出す")).toBeInTheDocument();
  });

  it("隠すときは枠を out にして操作から外し、中のシートへ隠していると伝える", () => {
    render(
      <SheetSwap isShown={false}>
        <ShownStateText name="一覧" />
      </SheetSwap>,
    );

    expect(swapFrame(/一覧/)).toHaveAttribute("data-sheet-swap", "out");
    expect(swapFrame(/一覧/)).toHaveAttribute("inert");
    expect(screen.getByText("一覧: 隠す")).toBeInTheDocument();
  });

  it("中身が null になっても、下へ戻る間に消えないよう、最後に受け取った中身を描く", () => {
    const { rerender } = render(
      <SheetSwap isShown={true}>
        <p>スパルタ</p>
      </SheetSwap>,
    );

    rerender(<SheetSwap isShown={false}>{null}</SheetSwap>);

    expect(screen.getByText("スパルタ")).toBeInTheDocument();
  });

  it("別の中身を受け取ると、前の中身を描き替える", () => {
    const { rerender } = render(
      <SheetSwap isShown={true}>
        <p>スパルタ</p>
      </SheetSwap>,
    );

    rerender(
      <SheetSwap isShown={true}>
        <p>アテネ</p>
      </SheetSwap>,
    );

    expect(screen.getByText("アテネ")).toBeInTheDocument();
    expect(screen.queryByText("スパルタ")).toBeNull();
  });
});
