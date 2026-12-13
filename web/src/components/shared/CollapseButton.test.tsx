/**
 * 検証するのは、読み上げの名前と閉じる向きの出し分けと、押下が `onClick` へ渡ることである。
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
