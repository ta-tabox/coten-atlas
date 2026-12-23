import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import SeriesCandidateOverlay from "@/components/series-candidates/SeriesCandidateOverlay";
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

const WIDE_SCREEN = 1000;
const TALL_SCREEN = 800;

/**
 * 一覧の内容の高さ（scrollHeight）を `height` にする。
 * jsdom は寸法を計算しないので、測る値を差し込む。
 */
function stubListHeight(height: number) {
  vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(
    height,
  );
}

/** 画面を `WIDE_SCREEN` x `TALL_SCREEN` にして、`anchor` の代表点に候補の一覧を描く。 */
function renderOverlay({
  anchor,
  bottomClearance = 0,
}: {
  anchor: { x: number; y: number };
  bottomClearance?: number;
}) {
  vi.stubGlobal("innerWidth", WIDE_SCREEN);
  vi.stubGlobal("innerHeight", TALL_SCREEN);

  const { container } = render(
    <SeriesCandidateOverlay
      candidates={[ROMA]}
      anchor={anchor}
      topClearance={56}
      bottomClearance={bottomClearance}
      leftClearance={0}
      rightClearance={0}
      onSelect={() => {}}
      onClose={() => {}}
    />,
  );

  return {
    frame: container.firstElementChild as HTMLElement,
    list: container.querySelector<HTMLElement>("[data-candidate-list]"),
    arrow: screen
      .getByRole("complementary")
      .querySelector<HTMLElement>("[data-candidate-arrow]"),
  };
}

describe("SeriesCandidateOverlay", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("上に収まるとき、枠の下辺を代表点の 22px 上に置き、矢印が代表点の真下を指す", () => {
    stubListHeight(100);

    const { frame, arrow } = renderOverlay({ anchor: { x: 500, y: 300 } });

    expect(frame.style.top).toBe("278px");
    expect(frame.style.left).toBe("356px");
    expect(frame.className).toContain("-translate-y-full");
    expect(arrow?.style.left).toBe("138px");
    expect(arrow?.className).toContain("-bottom-1.5");
  });

  it("上の空きが吹き出しの高さより狭いとき、枠の上辺を代表点の 22px 下に置き、矢印を上辺から出す", () => {
    stubListHeight(100);

    const { frame, arrow } = renderOverlay({ anchor: { x: 500, y: 100 } });

    expect(frame.style.top).toBe("122px");
    expect(frame.className).not.toContain("-translate-y-full");
    expect(arrow?.className).toContain("-top-1.5");
  });

  it("上にも下にも収まらないとき、広い方の高さまで一覧の高さを縮める", () => {
    stubListHeight(500);

    const { frame, list } = renderOverlay({
      anchor: { x: 500, y: 150 },
      bottomClearance: 560,
    });

    // 上は 150 - 22 - 56 = 72px、下は 800 - 560 - 172 = 68px。
    expect(frame.style.top).toBe("128px");
    expect(list?.style.maxHeight).toBe("72px");
  });
});
