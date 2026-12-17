/**
 * 検証するのは、件数の表示と押下が `onOpen` を呼ぶかである。
 */

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import CrossThemeOpenButton from "@/components/cross-theme/CrossThemeOpenButton";

describe("CrossThemeOpenButton", () => {
  it("件数を添えたボタンを押すと onOpen を呼ぶ", () => {
    const onOpen = vi.fn();

    render(<CrossThemeOpenButton seriesCount={13} onOpen={onOpen} />);
    fireEvent.click(screen.getByRole("button", { name: /横断テーマ\s*13件/ }));

    expect(onOpen).toHaveBeenCalledOnce();
  });
});
