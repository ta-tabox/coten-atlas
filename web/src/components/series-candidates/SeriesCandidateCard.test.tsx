import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import SeriesCandidateCard from "@/components/series-candidates/SeriesCandidateCard";
import type { Series } from "@/lib/schema/series";

const ROMA: Series = {
  id: "julius-caesar",
  title: "カエサル",
  anchor: "rome",
  timeRange: { start: -100, end: -44 },
  region: "ヨーロッパ",
  season: 1,
  links: {},
  tags: [],
};

const TEISEI: Series = { ...ROMA, id: "teisei-roma", title: "帝政ローマ" };

/** 枠の外に置く段落と一緒に、2 件の候補を持つ枠を描く。 */
function renderCard(
  onSelect = () => {},
  onClose = () => {},
  placement: { side: "above" | "below"; maxHeightPx: number } = {
    side: "above",
    maxHeightPx: 192,
  },
) {
  return render(
    <>
      <p>外</p>
      <SeriesCandidateCard
        candidates={[ROMA, TEISEI]}
        arrowLeftPx={100}
        {...placement}
        onSelect={onSelect}
        onClose={onClose}
      />
    </>,
  );
}

describe("SeriesCandidateCard", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("候補のシリーズごとに、タイトルと年代の行を並べ、見出しを出さない", () => {
    renderCard();

    expect(
      screen.getByRole("button", { name: /カエサル/ }).textContent,
    ).toContain("前100年〜前44年");
    expect(screen.getByRole("button", { name: /帝政ローマ/ })).toBeDefined();
    expect(screen.queryByRole("heading")).toBeNull();
  });

  it("矢印を、吹き出しの左端から arrowLeftPx の位置に置く", () => {
    renderCard();

    const arrow = document.querySelector<HTMLElement>("[data-candidate-arrow]");

    expect(arrow?.style.left).toBe("94px");
  });

  it("side が below のとき、矢印を上辺から出し、maxHeightPx を一覧の高さの上限にする", () => {
    renderCard(undefined, undefined, { side: "below", maxHeightPx: 80 });

    const arrow = document.querySelector<HTMLElement>("[data-candidate-arrow]");
    const list = document.querySelector<HTMLElement>("[data-candidate-list]");

    expect(arrow?.className).toContain("-top-1.5");
    expect(arrow?.className).not.toContain("-bottom-1.5");
    expect(list?.style.maxHeight).toBe("80px");
  });

  it("行を押すと、動きが見える間待ってから、そのシリーズの id で onSelect を呼ぶ", () => {
    vi.useFakeTimers();

    const onSelect = vi.fn();
    renderCard(onSelect);

    fireEvent.click(screen.getByRole("button", { name: /帝政ローマ/ }));

    expect(onSelect).not.toHaveBeenCalled();
    expect(document.querySelector("[data-press-ripple]")).not.toBeNull();

    act(() => {
      vi.advanceTimersByTime(300);
    });

    expect(onSelect).toHaveBeenCalledWith("teisei-roma");
  });

  it("行を押すと、選択が移るまでに吹き出しを消す動きを始める", () => {
    vi.useFakeTimers();
    renderCard();

    fireEvent.click(screen.getByRole("button", { name: /帝政ローマ/ }));

    expect(
      screen.getByRole("complementary", { name: "重なっているシリーズ" }),
    ).toHaveAttribute("data-leaving", "true");
  });

  it("待っている間に別の行を押しても、onSelect は 1 回だけ呼ぶ", () => {
    vi.useFakeTimers();

    const onSelect = vi.fn();
    renderCard(onSelect);

    fireEvent.click(screen.getByRole("button", { name: /帝政ローマ/ }));
    fireEvent.click(screen.getByRole("button", { name: /カエサル/ }));
    act(() => {
      vi.advanceTimersByTime(300);
    });

    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith("teisei-roma");
  });

  it("待っている間に押した別の行には、波を出さない", () => {
    vi.useFakeTimers();
    renderCard();

    fireEvent.click(screen.getByRole("button", { name: /帝政ローマ/ }));
    fireEvent.click(screen.getByRole("button", { name: /カエサル/ }));

    expect(document.querySelectorAll("[data-press-ripple]")).toHaveLength(1);
  });

  it("待ちが明けて onSelect を呼んだ後は、同じ枠の次の押下も受ける", () => {
    vi.useFakeTimers();

    const onSelect = vi.fn();
    renderCard(onSelect);

    fireEvent.click(screen.getByRole("button", { name: /帝政ローマ/ }));
    act(() => {
      vi.advanceTimersByTime(300);
    });
    fireEvent.click(screen.getByRole("button", { name: /カエサル/ }));
    act(() => {
      vi.advanceTimersByTime(300);
    });

    expect(onSelect).toHaveBeenNthCalledWith(2, "julius-caesar");
  });

  it("待っている枠が閉じると、onSelect を呼ばない", () => {
    vi.useFakeTimers();

    const onSelect = vi.fn();
    const { unmount } = render(
      <SeriesCandidateCard
        candidates={[ROMA, TEISEI]}
        arrowLeftPx={100}
        side="above"
        maxHeightPx={192}
        onSelect={onSelect}
        onClose={() => {}}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /帝政ローマ/ }));
    unmount();
    act(() => {
      vi.advanceTimersByTime(300);
    });

    expect(onSelect).not.toHaveBeenCalled();
  });

  it("動きを減らす設定では、待たずに onSelect を呼ぶ", () => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({ matches: true })),
    );

    const onSelect = vi.fn();
    renderCard(onSelect);

    fireEvent.click(screen.getByRole("button", { name: /帝政ローマ/ }));

    expect(onSelect).toHaveBeenCalledWith("teisei-roma");
  });

  it("各行の右端に、押せることを示す山形を出す", () => {
    renderCard();

    expect(document.querySelectorAll("[data-series-chevron]")).toHaveLength(2);
  });

  it("枠の外を押すと、消える動きを始め、動きが終わってから onClose を呼ぶ。枠の中を押しても始めない", () => {
    const onClose = vi.fn();
    renderCard(() => {}, onClose);

    const card = screen.getByRole("complementary", {
      name: "重なっているシリーズ",
    });

    fireEvent.pointerDown(screen.getByRole("button", { name: /カエサル/ }));

    expect(card).toHaveAttribute("data-leaving", "false");

    fireEvent.pointerDown(screen.getByText("外"));

    expect(card).toHaveAttribute("data-leaving", "true");
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.animationEnd(card);

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("Escape キーを押すと、消える動きが終わってから onClose を呼ぶ", () => {
    const onClose = vi.fn();
    renderCard(() => {}, onClose);

    fireEvent.keyDown(document, { key: "Escape" });

    expect(onClose).not.toHaveBeenCalled();

    fireEvent.animationEnd(
      screen.getByRole("complementary", { name: "重なっているシリーズ" }),
    );

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("動きを減らす設定では、枠の外を押すと動きを待たずに onClose を呼ぶ", () => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({ matches: true })),
    );

    const onClose = vi.fn();
    renderCard(() => {}, onClose);

    fireEvent.pointerDown(screen.getByText("外"));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("行を押して待っている間に枠の外を押すと、動きを待たずに onClose を呼び、onSelect を呼ばない", () => {
    vi.useFakeTimers();

    const onSelect = vi.fn();
    const onClose = vi.fn();
    const { unmount } = renderCard(onSelect, onClose);

    fireEvent.click(screen.getByRole("button", { name: /帝政ローマ/ }));
    fireEvent.pointerDown(screen.getByText("外"));

    expect(onClose).toHaveBeenCalledTimes(1);

    unmount();

    act(() => {
      vi.advanceTimersByTime(300);
    });

    expect(onSelect).not.toHaveBeenCalled();
  });

  it("吹き出しは矢印の先を原点に広がる", () => {
    renderCard(undefined, undefined, { side: "below", maxHeightPx: 192 });

    expect(
      screen.getByRole("complementary", { name: "重なっているシリーズ" }).style
        .transformOrigin,
    ).toBe("100px 0%");
  });
});
