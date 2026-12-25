import { fireEvent, render } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import StickyHeader from "@/components/shared/StickyHeader";

/** 見出しを入れた区画を描き、区画の上端が見出しの上端より `hiddenPx` だけ上にある配置にする関数と、描いた要素を返す。 */
function renderInSection(hasEdge: boolean) {
  const { container } = render(
    <section>
      <StickyHeader hasEdge={hasEdge}>エピソード</StickyHeader>
    </section>,
  );
  const section = container.querySelector("section");

  if (section === null) {
    throw new Error("区画が描かれていない");
  }

  return {
    container,
    scrollTo: (hiddenPx: number) => {
      vi.spyOn(section, "getBoundingClientRect").mockReturnValue(
        new DOMRect(0, -hiddenPx, 0, 0),
      );
      fireEvent.scroll(section);
    },
  };
}

it("区画の中身が見出しの下へ隠れている間だけ、見出しの下のぼかしを出す", () => {
  const { container, scrollTo } = renderInSection(true);
  const edge = container.querySelector("[data-scroll-edge]");

  expect(edge).toHaveAttribute("data-scrolled", "false");

  scrollTo(40);
  expect(edge).toHaveAttribute("data-scrolled", "true");

  scrollTo(0);
  expect(edge).toHaveAttribute("data-scrolled", "false");
});

it("hasEdge が false なら、ぼかしの要素を置かない", () => {
  const { container } = renderInSection(false);

  expect(container.querySelector("[data-scroll-edge]")).toBeNull();
});
