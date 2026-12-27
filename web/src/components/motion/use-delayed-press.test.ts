import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  PRESS_WAIT_MS,
  useDelayedPress,
} from "@/components/motion/use-delayed-press";

describe("useDelayedPress", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("押しても、押したときの動きが見える間は結果を反映せず、待ちが明けると押した値で反映する", () => {
    const onPress = vi.fn();
    const { result } = renderHook(() => useDelayedPress(onPress));

    act(() => {
      expect(result.current.press("sparta")).toBe(true);
    });
    act(() => vi.advanceTimersByTime(PRESS_WAIT_MS - 1));

    expect(onPress).not.toHaveBeenCalled();
    expect(result.current.isWaiting).toBe(true);

    act(() => vi.advanceTimersByTime(1));

    expect(onPress).toHaveBeenCalledExactlyOnceWith("sparta");
    expect(result.current.isWaiting).toBe(false);
  });

  it("待っている途中の押下は受けずに false を返し、先の押下だけを反映する", () => {
    const onPress = vi.fn();
    const { result } = renderHook(() => useDelayedPress(onPress));

    act(() => {
      result.current.press("sparta");
    });
    act(() => {
      expect(result.current.press("athens")).toBe(false);
    });
    act(() => vi.advanceTimersByTime(PRESS_WAIT_MS));

    expect(onPress).toHaveBeenCalledExactlyOnceWith("sparta");
  });

  it("動きを減らす設定の端末では、待たずに反映する", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    const onPress = vi.fn();
    const { result } = renderHook(() => useDelayedPress(onPress));

    act(() => {
      expect(result.current.press("sparta")).toBe(true);
    });

    expect(onPress).toHaveBeenCalledExactlyOnceWith("sparta");
    expect(result.current.isWaiting).toBe(false);
  });

  it("待っている途中にアンマウントされると、反映しない", () => {
    const onPress = vi.fn();
    const { result, unmount } = renderHook(() => useDelayedPress(onPress));

    act(() => {
      result.current.press("sparta");
    });
    unmount();
    vi.advanceTimersByTime(PRESS_WAIT_MS);

    expect(onPress).not.toHaveBeenCalled();
  });
});
