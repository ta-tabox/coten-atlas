/**
 * 一覧パネルと詳細を閉じるボタンの部品（`CollapseButton`）の単体テストを置く。
 * 押すと `onClick` を呼ぶことと、閉じる向き（左・右・下）を `data-collapse-direction` に出すことを検証する。
 *
 * どの部品がどの向きを渡すかは `SeriesPanel.test.tsx`・`SeriesDetailCard.test.tsx`・`SeriesDetailSheetNavigation.test.tsx` が検証するので、ここには書かない。
 */

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import CollapseButton from "@/components/shared/CollapseButton";

afterEach(cleanup);

describe("CollapseButton", () => {
  it("押すと onClick を呼ぶ", () => {
    const onClick = vi.fn();
    render(
      <CollapseButton
        label="詳細を閉じる"
        direction="right"
        onClick={onClick}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "詳細を閉じる" }));

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it.each(["left", "right", "down"] as const)(
    "閉じる向き %s を、ボタンの data-collapse-direction に出す",
    (direction) => {
      render(
        <CollapseButton
          label="閉じる"
          direction={direction}
          onClick={() => {}}
        />,
      );

      expect(screen.getByRole("button", { name: "閉じる" })).toHaveAttribute(
        "data-collapse-direction",
        direction,
      );
    },
  );
});
