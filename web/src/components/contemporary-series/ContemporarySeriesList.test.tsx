/**
 * 検証するのは、並びへの操作と、その操作が画面のほかの部品へ伝える内容の対応である。
 * 行の中身の見た目は `ContemporarySeriesItem.test.tsx` が検証し、伝わった先の動きは受け取る部品のテストが検証する。
 */

import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ContemporarySeriesList from "@/components/contemporary-series/ContemporarySeriesList";
import { ATHENS, SPARTA } from "@/components/map/__fixtures__/map-catalog";
import { SeriesHighlightContext } from "@/components/series-highlight/use-series-highlight";

const setHighlightedSeriesId = vi.fn();

/** スパルタの期間の枠に、アテネの行だけを並べて描く。 */
function renderList() {
  return render(
    <SeriesHighlightContext
      value={{ highlightedSeriesId: null, setHighlightedSeriesId }}
    >
      <ContemporarySeriesList
        contemporarySeries={[{ series: ATHENS, placeName: null }]}
        isByStartYear={false}
        frame={SPARTA.timeRange}
        onSelect={() => {}}
      />
    </SeriesHighlightContext>,
  );
}

/** マウスを持つ端末か（`(hover: hover)` に当たるか）を `hasMouse` にする。 */
function stubMouse(hasMouse: boolean): void {
  vi.stubGlobal("matchMedia", () => ({ matches: hasMouse }));
}

beforeEach(() => {
  setHighlightedSeriesId.mockClear();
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

    expect(setHighlightedSeriesId).toHaveBeenLastCalledWith(ATHENS.id);

    fireEvent.pointerLeave(screen.getByRole("list"), { pointerType: "mouse" });

    expect(setHighlightedSeriesId).toHaveBeenLastCalledWith(null);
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

    expect(setHighlightedSeriesId).not.toHaveBeenCalled();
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

      expect(setHighlightedSeriesId.mock.calls).toEqual(calls);
    },
  );

  it("フォーカスが並びの外へ移ると null を知らせ、並びの中の行へ移る間は知らせない", () => {
    renderList();

    const button = screen.getByRole("button");

    fireEvent.blur(button, { relatedTarget: button });

    expect(setHighlightedSeriesId).not.toHaveBeenCalled();

    fireEvent.blur(button, { relatedTarget: document.body });

    expect(setHighlightedSeriesId).toHaveBeenLastCalledWith(null);
  });

  it("離れないまま並びが消えても null を知らせる", () => {
    const { unmount } = renderList();

    fireEvent.pointerEnter(screen.getByRole("listitem"), {
      pointerType: "mouse",
    });
    unmount();

    expect(setHighlightedSeriesId).toHaveBeenLastCalledWith(null);
  });
});
