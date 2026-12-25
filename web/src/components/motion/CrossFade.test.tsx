/**
 * 検証するのは、中身が替わるときに前の中身を重ねて残すかと、残した中身をいつ取り除くかである。
 */

import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import CrossFade from "@/components/motion/CrossFade";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("CrossFade", () => {
  it("中身が替わると、前の中身が消え終わるまで、次の中身と重ねて残す", () => {
    const { rerender } = render(<CrossFade swapKey="a">1869</CrossFade>);

    rerender(<CrossFade swapKey="b">1712</CrossFade>);

    expect(screen.getByText("1869")).toBeInTheDocument();
    expect(screen.getByText("1712")).toBeInTheDocument();

    fireEvent.animationEnd(screen.getByText("1869"));

    expect(screen.queryByText("1869")).toBeNull();
    expect(screen.getByText("1712")).toBeInTheDocument();
  });

  it("動きを減らす設定の端末では、前の中身を残さない", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));

    const { rerender } = render(<CrossFade swapKey="a">1869</CrossFade>);

    rerender(<CrossFade swapKey="b">1712</CrossFade>);

    expect(screen.queryByText("1869")).toBeNull();
    expect(screen.getByText("1712")).toBeInTheDocument();
  });
});
