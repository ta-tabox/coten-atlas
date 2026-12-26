import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DESKTOP_MEDIA_QUERY } from "@/components/screen/panel-layout";
import { useIsDesktop } from "@/components/screen/use-is-desktop";

/** グローバルの `matchMedia` を差し替え、デスクトップの幅に当たるかを変えて購読へ知らせる関数を返す。 */
function stubDesktopQuery(initialMatches: boolean) {
  const listeners = new Set<() => void>();
  let matches = initialMatches;

  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query === DESKTOP_MEDIA_QUERY && matches,
    addEventListener: (_type: string, listener: () => void) =>
      listeners.add(listener),
    removeEventListener: (_type: string, listener: () => void) =>
      listeners.delete(listener),
  }));

  return (nextMatches: boolean) => {
    matches = nextMatches;
    act(() => {
      for (const listener of listeners) {
        listener();
      }
    });
  };
}

describe("useIsDesktop", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each([true, false])(
    "デスクトップの幅の条件に当たるかが %s なら、その値を返す",
    (matches) => {
      stubDesktopQuery(matches);

      const { result } = renderHook(() => useIsDesktop());

      expect(result.current).toBe(matches);
    },
  );

  it("画面の幅の条件が変わると、変わった後の値を返す", () => {
    const changeMatches = stubDesktopQuery(false);
    const { result } = renderHook(() => useIsDesktop());

    changeMatches(true);

    expect(result.current).toBe(true);
  });
});
