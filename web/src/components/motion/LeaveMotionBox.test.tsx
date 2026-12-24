/**
 * 検証するのは、中身が無くなったときに、最後の中身をいつまで描くかである。
 * jsdom は CSS の動きを走らせないので、動きの終わりは `animationend` を送って知らせる。
 */

import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import LeaveMotionBox from "@/components/motion/LeaveMotionBox";

/** 中身を描いた枠を描き、中身を渡して描き直す関数を返す。 */
function renderBox() {
  const box = (text: string | null) => (
    <LeaveMotionBox className="">
      {text === null ? null : <p>{text}</p>}
    </LeaveMotionBox>
  );
  const { container, rerender } = render(box("カード"));

  return {
    frame: () => container.firstElementChild as HTMLElement,
    redraw: (text: string | null) => rerender(box(text)),
  };
}

describe("LeaveMotionBox", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("中身が無くなると、縮む動きが終わるまで最後の中身を操作できない形で描き、終わると取り除く", () => {
    const { frame, redraw } = renderBox();

    redraw(null);

    expect(screen.getByText("カード")).toBeInTheDocument();
    expect(frame()).toHaveAttribute("inert");

    // 中身の動きの終わりは枠へ伝わるが、枠はまだ縮んでいる途中である。
    fireEvent.animationEnd(screen.getByText("カード"));

    expect(screen.getByText("カード")).toBeInTheDocument();

    fireEvent.animationEnd(frame());

    expect(screen.queryByText("カード")).toBeNull();
  });

  it("縮む途中で次の中身が来ると、すぐに次の中身を操作できる形で描く", () => {
    const { frame, redraw } = renderBox();

    redraw(null);
    redraw("次のカード");

    expect(screen.queryByText("カード")).toBeNull();
    expect(screen.getByText("次のカード")).toBeInTheDocument();
    expect(frame()).not.toHaveAttribute("inert");
  });

  it("動きを減らす設定の端末では、すぐに取り除く", () => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({ matches: true })),
    );

    const { redraw } = renderBox();

    redraw(null);

    expect(screen.queryByText("カード")).toBeNull();
  });
});
