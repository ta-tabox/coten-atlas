/**
 * 検証するのは、マウス・タッチ・キーボードのどの操作で、どのシリーズを指していると知らせるかである。
 * 知らせを受けた地図の点の動きは `use-point-highlight.test.ts` が検証する。
 */

import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ContemporarySeriesList from "@/components/contemporary-series/ContemporarySeriesList";
import { ATHENS, SPARTA } from "@/components/map/__fixtures__/map-catalog";

const onHighlightChange = vi.fn();

/** スパルタの期間の枠に、アテネの行だけを並べて描く。 */
function renderList() {
  return render(
    <ContemporarySeriesList
      contemporarySeries={[{ series: ATHENS, placeName: null }]}
      isByStartYear={false}
      frame={SPARTA.timeRange}
      onSelect={() => {}}
      onHighlightChange={onHighlightChange}
    />,
  );
}

/** マウスを持つ端末か（`(hover: hover)` に当たるか）を `hasMouse` にする。 */
function stubMouse(hasMouse: boolean): void {
  vi.stubGlobal("matchMedia", () => ({ matches: hasMouse }));
}

beforeEach(() => {
  onHighlightChange.mockClear();
  stubMouse(true);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("ContemporarySeriesList", () => {
  it("行にマウスを載せるとシリーズの id を、並びから離れると null を知らせる", () => {
    renderList();
    fireEvent.pointerEnter(screen.getByRole("listitem"), {
      pointerType: "mouse",
    });

    expect(onHighlightChange).toHaveBeenLastCalledWith(ATHENS.id);

    fireEvent.pointerLeave(screen.getByRole("list"), { pointerType: "mouse" });

    expect(onHighlightChange).toHaveBeenLastCalledWith(null);
  });

  it.each([
    { name: "指で触れても", pointerType: "touch", hasMouse: true },
    {
      name: "タップの後にブラウザがマウスの動きも送っても、マウスを持たない端末では",
      pointerType: "mouse",
      hasMouse: false,
    },
  ])("$name知らせない", ({ pointerType, hasMouse }) => {
    stubMouse(hasMouse);
    renderList();
    fireEvent.pointerEnter(screen.getByRole("listitem"), { pointerType });

    expect(onHighlightChange).not.toHaveBeenCalled();
  });

  it.each([
    { name: "キーボードで", isFocusVisible: true, calls: [[ATHENS.id]] },
    { name: "マウスか指で押して", isFocusVisible: false, calls: [] },
  ])(
    "$name行にフォーカスが移ったときの知らせは $calls である",
    ({ isFocusVisible, calls }) => {
      renderList();

      const button = screen.getByRole("button");

      vi.spyOn(button, "matches").mockReturnValue(isFocusVisible);
      fireEvent.focus(button);

      expect(onHighlightChange.mock.calls).toEqual(calls);
    },
  );

  it("フォーカスが並びの外へ移ると null を知らせ、並びの中の行へ移る間は知らせない", () => {
    renderList();

    const button = screen.getByRole("button");

    fireEvent.blur(button, { relatedTarget: button });

    expect(onHighlightChange).not.toHaveBeenCalled();

    fireEvent.blur(button, { relatedTarget: document.body });

    expect(onHighlightChange).toHaveBeenLastCalledWith(null);
  });

  it("離れないまま並びが消えても null を知らせる", () => {
    const { unmount } = renderList();

    fireEvent.pointerEnter(screen.getByRole("listitem"), {
      pointerType: "mouse",
    });
    unmount();

    expect(onHighlightChange).toHaveBeenLastCalledWith(null);
  });
});
