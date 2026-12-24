/**
 * 検証するのは、タグの列の開閉と、絞り込み中を示す点と、選択中に行を操作できなくすることである。
 * 開いた列の中の表示は `SeriesPanelTagFilter.test.tsx`、画面の幅ごとの配線は `MapCanvas.test.tsx` が検証する。
 */

import { fireEvent, render, screen } from "@testing-library/react";
import { type ComponentProps, useState } from "react";
import { describe, expect, it } from "vitest";
import SeriesPanelTagFilterRow from "@/components/series-panel/SeriesPanelTagFilterRow";

/** 開閉を親の代わりに持ち、閉じた状態から始めて、`props` で上書きした行を描く。 */
function OpenableTagFilterRow(
  props: Partial<ComponentProps<typeof SeriesPanelTagFilterRow>>,
) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <SeriesPanelTagFilterRow
      tags={[
        { tag: "戦争", seriesCount: 2 },
        { tag: "人物", seriesCount: 1 },
      ]}
      selectedTags={[]}
      onSelectedTagsChange={() => {}}
      isTagFilterOpen={isOpen}
      onTagFilterOpenChange={setIsOpen}
      isCrossThemeOpen={false}
      selectedSeriesId={null}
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

describe("SeriesPanelTagFilterRow", () => {
  it("初めはタグの列を閉じていて、ボタンを押すとタグの列が開き、もう一度押すと閉じる", () => {
    render(<OpenableTagFilterRow />);

    expect(toggle()).toHaveAttribute("aria-expanded", "false");
    expect(isTagListClosed()).toBe(true);

    fireEvent.click(toggle());
    expect(toggle()).toHaveAttribute("aria-expanded", "true");
    expect(isTagListClosed()).toBe(false);

    fireEvent.click(toggle());
    expect(isTagListClosed()).toBe(true);
  });

  it("絞り込んでいる間だけ、列の開閉によらず、開閉するボタンに点を付けて絞り込み中だと読み上げる", () => {
    const { container, rerender } = render(<OpenableTagFilterRow />);

    expect(container.querySelector("[data-tag-filter-dot]")).toBeNull();
    expect(toggle()).toHaveAccessibleName("タグで絞り込む");

    rerender(<OpenableTagFilterRow selectedTags={["戦争", "人物"]} />);
    expect(container.querySelector("[data-tag-filter-dot]")).not.toBeNull();
    expect(toggle()).toHaveAccessibleName("タグで絞り込む（絞り込み中）");

    fireEvent.click(toggle());
    expect(container.querySelector("[data-tag-filter-dot]")).not.toBeNull();
  });

  it("選択中は、開閉するボタンも含めて操作できなくする", () => {
    render(<OpenableTagFilterRow selectedSeriesId="sparta" />);

    expect(toggle().closest("[inert]")).not.toBeNull();
  });
});
