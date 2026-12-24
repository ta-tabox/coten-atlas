/**
 * 検証するのは、選び直したときに背景を前の側の位置と幅から滑らせるかである。
 * jsdom は要素の位置を測れず `animate` も持たないので、選んだ列ごとの左端と幅を返す値と、呼び出しを記録するモックに差し替える。
 */

import { render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import SeriesListModeBackground from "@/components/series-panel/SeriesListModeBackground";

/** 列ごとの、背景の左端と幅（px）。 */
const COLUMN_SPANS = {
  onMap: { left: 1, width: 80 },
  crossTheme: { left: 81, width: 110 },
};

const animate = vi.fn();

/** 背景が居る列の位置と幅を返す。 */
function getColumnSpan(element: HTMLElement) {
  return element.classList.contains("col-start-2")
    ? COLUMN_SPANS.crossTheme
    : COLUMN_SPANS.onMap;
}

/** 背景の位置と幅を、`getSpan` が返す値として測らせる。 */
function stubSpan(
  getSpan: (element: HTMLElement) => { left: number; width: number },
): void {
  vi.spyOn(HTMLElement.prototype, "offsetLeft", "get").mockImplementation(
    function (this: HTMLElement) {
      return getSpan(this).left;
    },
  );
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockImplementation(
    function (this: HTMLElement) {
      return getSpan(this).width;
    },
  );
}

/** 地図の側を選んだ背景を描き、`isCrossThemeOpen` を渡して描き直す関数を返す。 */
function renderBackground() {
  const background = (isCrossThemeOpen: boolean) => (
    <SeriesListModeBackground
      isCrossThemeOpen={isCrossThemeOpen}
      className=""
    />
  );
  const { rerender } = render(background(false));

  return (isCrossThemeOpen: boolean) => rerender(background(isCrossThemeOpen));
}

describe("SeriesListModeBackground", () => {
  beforeEach(() => {
    animate.mockReset();
    HTMLElement.prototype.animate = animate;
    stubSpan(getColumnSpan);
  });

  afterEach(() => {
    Reflect.deleteProperty(HTMLElement.prototype, "animate");
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("選び直すと、前の側の位置と幅から、選んだ側の位置と幅へ滑らせる", () => {
    const select = renderBackground();

    expect(animate).not.toHaveBeenCalled();

    select(true);

    expect(animate).toHaveBeenCalledExactlyOnceWith(
      [
        { transform: "translateX(-80px)", width: "80px" },
        { transform: "none", width: "110px" },
      ],
      expect.anything(),
    );
  });

  it("選んでいる側が変わらなければ、描き直しても動かさない", () => {
    const select = renderBackground();

    select(false);

    expect(animate).not.toHaveBeenCalled();
  });

  it("動きを減らす設定の端末では、選び直しても動かさない", () => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({ matches: true })),
    );

    const select = renderBackground();

    select(true);

    expect(animate).not.toHaveBeenCalled();
  });

  it("滑っている途中で選び直すと、前の動きを止めてから位置と幅を測る", () => {
    const select = renderBackground();
    const cancel = vi.fn(() => stubSpan(getColumnSpan));

    animate.mockReturnValue({ cancel });
    select(true);

    // 滑っている途中の幅は、止めるまで動きの途中の値で測られる。
    stubSpan((element) => ({ ...getColumnSpan(element), width: 95 }));
    select(false);

    expect(cancel).toHaveBeenCalledOnce();
    expect(animate).toHaveBeenLastCalledWith(
      [
        { transform: "translateX(80px)", width: "110px" },
        { transform: "none", width: "80px" },
      ],
      expect.anything(),
    );
  });

  it("非表示の間に選び直しても、動かさない", () => {
    const select = renderBackground();

    stubSpan(() => ({ left: 0, width: 0 }));
    select(true);

    expect(animate).not.toHaveBeenCalled();
  });
});
