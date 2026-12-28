/**
 * 年代と場所の行（`SeriesPeriodPlace`）が、シリーズの注釈と補足の欄から何を出すかの単体テストを置く。
 * シリーズを替えたときに注釈が閉じることは、`key` を渡す側のテストが見る。
 * jsdom は `popover` を開閉しないので、押して開くことと閉じることと位置は `tests/e2e/series-detail/time-range-note.spec.ts` が見る。
 */

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import SeriesPeriodPlace from "@/components/series-detail/SeriesPeriodPlace";
import type { Series } from "@/lib/schema/series";

const NOTE = "老子の生年は伝承の一つです。";

const ROSHI_SOSHI: Series = {
  id: "roshi-soshi",
  title: "老子・荘子",
  anchor: "ku",
  anchorNote: "伝承地",
  timeRange: { start: -571, end: -286 },
  timeRangeNote: { kind: "uncertain", text: NOTE },
  region: "中国",
  season: 55,
  links: {},
  tags: ["人物", "思想"],
};

/** `ROSHI_SOSHI` の欄を `overrides` で差し替えたシリーズの行を描く。 */
function renderPeriodPlace(overrides: Partial<Series> = {}): void {
  render(
    <SeriesPeriodPlace
      series={{ ...ROSHI_SOSHI, ...overrides }}
      placeName="苦県"
    />,
  );
}

/** 注釈の文を持つ吹き出しを返し、無ければ throw する。 */
function getNotePopover(): HTMLElement {
  const popover = screen.getByText(NOTE).closest<HTMLElement>("[popover]");

  if (popover === null) {
    throw new Error("注釈の文が吹き出しの中に無い");
  }

  return popover;
}

/** ブラウザが `popover` を開閉した後に出す `toggle` のイベントを、`popover` に送る。 */
function firePopoverToggle(
  popover: HTMLElement,
  newState: "open" | "closed",
): void {
  fireEvent(popover, Object.assign(new Event("toggle"), { newState }));
}

describe("SeriesPeriodPlace", () => {
  it("注釈を持つシリーズでは、「諸説あり」のボタンが、押す前は見えない注釈の文を開閉の相手に指す", () => {
    renderPeriodPlace();

    const note = getNotePopover();

    expect(note).not.toBeVisible();
    expect(note).toHaveAttribute("popover", "auto");
    expect(screen.getByRole("button", { name: "諸説あり" })).toHaveAttribute(
      "popovertarget",
      note.id,
    );
  });

  it("注釈が開いている間だけ、「諸説あり」は開いていることを読み上げに伝える", () => {
    renderPeriodPlace();

    const button = screen.getByRole("button", { name: "諸説あり" });

    expect(button).toHaveAttribute("aria-expanded", "false");

    firePopoverToggle(getNotePopover(), "open");
    expect(button).toHaveAttribute("aria-expanded", "true");

    firePopoverToggle(getNotePopover(), "closed");
    expect(button).toHaveAttribute("aria-expanded", "false");
  });

  it("年が不確かな注釈のボタンは、文字とアイコンの両方を出す", () => {
    renderPeriodPlace();

    const button = screen.getByRole("button", { name: "諸説あり" });

    expect(button).toHaveTextContent("諸説あり");
    expect(button.querySelector("svg")).not.toBeNull();
  });

  it("年の採り方の注釈のボタンは、アイコンだけを出し、「年代の説明」と名乗る", () => {
    renderPeriodPlace({ timeRangeNote: { kind: "basis", text: NOTE } });

    const button = screen.getByRole("button", { name: "年代の説明" });

    expect(button.textContent).toBe("");
    expect(button.querySelector("svg")).not.toBeNull();
    expect(button).toHaveAttribute("popovertarget", getNotePopover().id);
    expect(screen.queryByText("諸説あり")).toBeNull();
  });

  it.each([
    ["uncertain", "諸説あり"],
    ["basis", "年代の説明"],
  ] as const)("%s の注釈のボタンを押すと、波を出す", (kind, name) => {
    renderPeriodPlace({ timeRangeNote: { kind, text: NOTE } });
    const button = screen.getByRole("button", { name });

    fireEvent.click(button);

    expect(button.querySelector("[data-press-ripple]")).not.toBeNull();
  });

  it("注釈を持たないシリーズにはボタンを出さない", () => {
    renderPeriodPlace({ timeRangeNote: undefined });

    expect(screen.getByText("前571年〜前286年")).toBeVisible();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("場所の行は、地域・地名の順に並べる", () => {
    renderPeriodPlace({ anchorNote: undefined });

    expect(screen.getByText("苦県").closest("p")).toHaveTextContent(
      /^中国·苦県$/,
    );
  });

  it("地域なしのシリーズの場所の行は、地名だけを出す", () => {
    renderPeriodPlace({ region: "地域なし", anchorNote: undefined });

    expect(screen.getByText("苦県").closest("p")).toHaveTextContent(/^苦県$/);
  });

  it("補足を持つシリーズの地名は、補足を括弧で添える", () => {
    renderPeriodPlace();

    expect(screen.getByText("苦県（伝承地）")).toBeVisible();
  });

  it("補足を持たないシリーズの地名は、そのまま出す", () => {
    renderPeriodPlace({ anchorNote: undefined });

    expect(screen.getByText("苦県")).toBeVisible();
  });

  it("始まりだけに「頃」を付けるシリーズの年代を「1162年頃〜1227年」と出す", () => {
    renderPeriodPlace({
      timeRange: { start: 1162, end: 1227 },
      approximateYears: ["start"],
    });

    expect(screen.getByText("1162年頃〜1227年")).toBeVisible();
  });
});
