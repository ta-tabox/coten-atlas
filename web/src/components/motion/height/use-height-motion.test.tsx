/**
 * 検証するのは、高さが変わった描画で、どの高さからどの高さへ動かすかである。
 * jsdom は要素の高さを測れず `animate` も持たないので、テストが決めた高さを返す値と、呼び出しを記録するモックに差し替える。
 */

import { render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useHeightMotion } from "@/components/motion/height/use-height-motion";

const animate = vi.fn();

/** 中身に合う高さ（px）。 */
let contentHeight = 0;
/**
 * 動きの途中で見えている高さ（px）。
 * 動いていなければ null。
 */
let movingHeight: number | null = null;

/** 高さを動かす要素を 1 つだけ描く。 */
function MovingBox() {
  return <div ref={useHeightMotion<HTMLDivElement>()} />;
}

/** 要素を高さ 100px で描き、中身に合う高さを変えて描き直す関数を返す。 */
function renderBox() {
  contentHeight = 100;

  const { rerender } = render(<MovingBox />);

  return (height: number) => {
    contentHeight = height;
    rerender(<MovingBox />);
  };
}

/** 途中の高さが `height` の動きを、`animate` が次に返すようにする。 */
function stubRunningMotion(height: number) {
  const motion = {
    playState: "running",
    startTime: 120 as number | null,
    cancel: vi.fn(() => {
      movingHeight = null;
      motion.startTime = null;
    }),
    play: vi.fn(),
  };

  animate.mockImplementationOnce(() => {
    movingHeight = height;

    return motion;
  });

  return motion;
}

/** `from` から `to` への高さの動きの、`animate` に渡るキーフレームを返す。 */
function heightFrames(from: number, to: number) {
  return [
    { height: `${from}px`, overflow: "hidden", "--scroll-overflow": "hidden" },
    { height: `${to}px`, overflow: "hidden", "--scroll-overflow": "hidden" },
  ];
}

describe("useHeightMotion", () => {
  beforeEach(() => {
    animate.mockReset();
    movingHeight = null;
    HTMLElement.prototype.animate = animate;
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(
      () => movingHeight ?? contentHeight,
    );
  });

  afterEach(() => {
    Reflect.deleteProperty(HTMLElement.prototype, "animate");
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("高さが変わると、前の高さから今の高さへ動かす", () => {
    const redraw = renderBox();

    expect(animate).not.toHaveBeenCalled();

    redraw(300);

    expect(animate).toHaveBeenCalledExactlyOnceWith(
      heightFrames(100, 300),
      expect.anything(),
    );
  });

  it("高さが変わらない描画では動かさない", () => {
    const redraw = renderBox();

    redraw(100);

    expect(animate).not.toHaveBeenCalled();
  });

  it("動きの途中で高さがまた変わると、見えている高さから動かし直す", () => {
    const redraw = renderBox();

    stubRunningMotion(220);
    redraw(300);
    redraw(150);

    expect(animate).toHaveBeenLastCalledWith(
      heightFrames(220, 150),
      expect.anything(),
    );
  });

  it("動きの途中に高さの変わらない描画が挟まっても、動きの始まった時刻を変えない", () => {
    const redraw = renderBox();
    const motion = stubRunningMotion(220);

    redraw(300);
    redraw(300);

    expect(animate).toHaveBeenCalledOnce();
    expect(motion.play).toHaveBeenCalledOnce();
    expect(motion.startTime).toBe(120);
  });

  it("描画の合間に高さが変わっていると、変わった後の高さから動かす", () => {
    let notifyResize = () => {};

    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(callback: () => void) {
          notifyResize = callback;
        }
        observe() {}
        disconnect() {}
      },
    );

    const redraw = renderBox();

    contentHeight = 180;
    notifyResize();
    redraw(300);

    expect(animate).toHaveBeenCalledExactlyOnceWith(
      heightFrames(180, 300),
      expect.anything(),
    );
  });

  it("非表示から戻った描画では動かさない", () => {
    const redraw = renderBox();

    redraw(0);
    redraw(300);

    expect(animate).not.toHaveBeenCalled();
  });

  it("画面の大きさが変わった描画では動かさない", () => {
    const redraw = renderBox();

    vi.stubGlobal("innerHeight", window.innerHeight - 200);
    redraw(80);

    expect(animate).not.toHaveBeenCalled();
  });

  it("動きを減らす設定の端末では動かさない", () => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({ matches: true })),
    );

    const redraw = renderBox();

    redraw(300);

    expect(animate).not.toHaveBeenCalled();
  });
});
