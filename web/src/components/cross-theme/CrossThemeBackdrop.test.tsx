/**
 * 検証するのは、層の押下と Escape キーが `onClose` を呼ぶかである。
 */

import { fireEvent, render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import CrossThemeBackdrop from "@/components/cross-theme/CrossThemeBackdrop";

describe("CrossThemeBackdrop", () => {
  it("層を押すと onClose を呼ぶ", () => {
    const onClose = vi.fn();
    const { container } = render(<CrossThemeBackdrop onClose={onClose} />);

    const backdrop = container.querySelector("[data-cross-theme-backdrop]");

    if (backdrop === null) {
      throw new Error("層が描かれていない");
    }

    fireEvent.click(backdrop);

    expect(onClose).toHaveBeenCalledOnce();
  });

  it("Escape キーで onClose を呼び、ほかのキーでは呼ばない", () => {
    const onClose = vi.fn();

    render(<CrossThemeBackdrop onClose={onClose} />);
    fireEvent.keyDown(document, { key: "Enter" });
    fireEvent.keyDown(document, { key: "Escape" });

    expect(onClose).toHaveBeenCalledOnce();
  });

  it("外した後は Escape キーで onClose を呼ばない", () => {
    const onClose = vi.fn();
    const { unmount } = render(<CrossThemeBackdrop onClose={onClose} />);

    unmount();
    fireEvent.keyDown(document, { key: "Escape" });

    expect(onClose).not.toHaveBeenCalled();
  });
});
