/**
 * 検証するのは、タグの列の開閉と、絞り込み中を示す点と、タグと解除の押下を待ってから返すことである。
 * 開いた列の中の表示は `SeriesPanelTagFilter.test.tsx`、画面の幅ごとの配線は `DesktopMapOverlays.test.tsx` と `MobileMapSheet.test.tsx` が検証する。
 */

import { act, fireEvent, render, screen } from "@testing-library/react";
import { type ComponentProps, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { PRESS_WAIT_MS } from "@/components/motion/use-delayed-press";
import SeriesPanelTagFilterSection from "@/components/series-panel/SeriesPanelTagFilterSection";

/** 開閉を親の代わりに持ち、閉じた状態から始めて、`props` で上書きした区画を描く。 */
function OpenableTagFilterSection(
  props: Partial<ComponentProps<typeof SeriesPanelTagFilterSection>>,
) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <SeriesPanelTagFilterSection
      tags={[
        { tag: "戦争", seriesCount: 2 },
        { tag: "人物", seriesCount: 1 },
      ]}
      selectedTags={[]}
      onSelectedTagsChange={() => {}}
      isTagFilterOpen={isOpen}
      onTagFilterOpenChange={setIsOpen}
      {...props}
    />
  );
}

/** タグの列を開閉するボタンを返す。 */
function toggle(): HTMLElement {
  return screen.getByRole("button", { name: /^タグで絞り込む/ });
}

/**
 * タグの列が閉じているかを返す。
 * jsdom は `globals.css` を読まないので、見えるかでなく、操作できない設定（`inert`）で見る。
 */
function isTagListClosed(): boolean {
  return (
    screen.getByRole("list", { name: "タグで絞り込む" }).closest("[inert]") !==
    null
  );
}

/** 名前が `name` のボタンを押し、押した結果を反映するまで待つ時間を進める。 */
function pressButton(name: string): void {
  vi.useFakeTimers();
  fireEvent.click(screen.getByRole("button", { name }));
  act(() => vi.advanceTimersByTime(PRESS_WAIT_MS));
  vi.useRealTimers();
}

describe("SeriesPanelTagFilterSection", () => {
  it("初めはタグの列を閉じていて、ボタンを押すとタグの列が開き、もう一度押すと閉じる", () => {
    render(<OpenableTagFilterSection />);

    expect(toggle()).toHaveAttribute("aria-expanded", "false");
    expect(isTagListClosed()).toBe(true);

    fireEvent.click(toggle());
    expect(toggle()).toHaveAttribute("aria-expanded", "true");
    expect(isTagListClosed()).toBe(false);

    fireEvent.click(toggle());
    expect(isTagListClosed()).toBe(true);
  });

  it("絞り込んだまま列を閉じている間だけ開閉するボタンに点を付け、絞り込み中だとは列を開いても読み上げる", () => {
    const { container, rerender } = render(<OpenableTagFilterSection />);
    const dot = () => container.querySelector("[data-tag-filter-dot]");

    expect(dot()).toHaveAttribute("data-shown", "false");
    expect(toggle()).toHaveAccessibleName("タグで絞り込む");

    rerender(<OpenableTagFilterSection selectedTags={["戦争", "人物"]} />);
    expect(dot()).toHaveAttribute("data-shown", "true");
    expect(toggle()).toHaveAccessibleName("タグで絞り込む（絞り込み中）");

    fireEvent.click(toggle());
    expect(dot()).toHaveAttribute("data-shown", "false");
    expect(toggle()).toHaveAccessibleName("タグで絞り込む（絞り込み中）");
  });

  it("絞り込んでいる間だけ、解除のボタンを出す", () => {
    const { rerender } = render(<OpenableTagFilterSection />);
    // jsdom は Tailwind の CSS を読まないので、見えるかでなく、出し入れを決める属性で見る。
    const clearButton = screen
      .getByRole("button", { name: "絞り込みを解除" })
      .closest("[data-tag-filter-clear]");

    expect(clearButton).toHaveAttribute("data-open", "false");

    rerender(<OpenableTagFilterSection selectedTags={["戦争"]} />);
    expect(clearButton).toHaveAttribute("data-open", "true");
  });

  it("タグの列を閉じたまま解除のボタンを押すと、空配列を渡して onSelectedTagsChange を呼ぶ", () => {
    const onSelectedTagsChange = vi.fn();

    render(
      <OpenableTagFilterSection
        selectedTags={["戦争", "人物"]}
        onSelectedTagsChange={onSelectedTagsChange}
      />,
    );
    expect(isTagListClosed()).toBe(true);
    pressButton("絞り込みを解除");

    expect(onSelectedTagsChange).toHaveBeenCalledExactlyOnceWith([]);
  });

  it("解除を待っている間にタグを押しても、解除だけを返す", () => {
    const onSelectedTagsChange = vi.fn();

    render(
      <OpenableTagFilterSection
        selectedTags={["戦争"]}
        onSelectedTagsChange={onSelectedTagsChange}
      />,
    );
    fireEvent.click(toggle());
    vi.useFakeTimers();
    fireEvent.click(screen.getByRole("button", { name: "絞り込みを解除" }));
    fireEvent.click(screen.getByRole("button", { name: "人物" }));
    act(() => vi.advanceTimersByTime(PRESS_WAIT_MS));
    vi.useRealTimers();

    expect(onSelectedTagsChange).toHaveBeenCalledExactlyOnceWith([]);
  });
});
