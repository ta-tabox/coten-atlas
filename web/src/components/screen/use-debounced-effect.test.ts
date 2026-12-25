import { renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useDebouncedEffect } from "@/components/screen/use-debounced-effect";

const DELAY_MS = 300;

describe("useDebouncedEffect", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("deps が待ちの間に変わり続けても、最後の変化から待ちが明けた後に 1 回だけ effect を呼ぶ", () => {
    const effect = vi.fn();
    const { rerender } = renderHook(
      ({ value }) => useDebouncedEffect(effect, DELAY_MS, [value]),
      { initialProps: { value: 0 } },
    );

    for (let value = 1; value <= 200; value += 1) {
      rerender({ value });
      vi.advanceTimersByTime(DELAY_MS - 1);
    }

    expect(effect).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);

    expect(effect).toHaveBeenCalledOnce();
  });

  it("待ちが明けるまでに unmount されると、effect を呼ばない", () => {
    const effect = vi.fn();
    const { unmount } = renderHook(() =>
      useDebouncedEffect(effect, DELAY_MS, []),
    );

    unmount();
    vi.advanceTimersByTime(DELAY_MS);

    expect(effect).not.toHaveBeenCalled();
  });

  it("待ちの間に effect の関数が差し替わると、呼ぶ時点の最新の関数を呼ぶ", () => {
    const first = vi.fn();
    const latest = vi.fn();
    const { rerender } = renderHook(
      ({ effect }) => useDebouncedEffect(effect, DELAY_MS, []),
      { initialProps: { effect: first } },
    );

    rerender({ effect: latest });
    vi.advanceTimersByTime(DELAY_MS);

    expect(first).not.toHaveBeenCalled();
    expect(latest).toHaveBeenCalledOnce();
  });
});
