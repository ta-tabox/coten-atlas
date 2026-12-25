/**
 * 検証するのは、スクロールの位置に応じて上端のぼかしを出し消しすることである。
 */

import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import ScrollFrame from "@/components/shared/ScrollFrame";

it("先頭から離れている間だけ、上端のぼかしを出す", () => {
  const { container } = render(
    <ScrollFrame className="p-2">
      <p>中身</p>
    </ScrollFrame>,
  );
  const edge = container.querySelector("[data-scroll-edge]");
  const scroller = screen.getByText("中身").parentElement as HTMLElement;

  expect(edge).toHaveAttribute("data-scrolled", "false");

  fireEvent.scroll(scroller, { target: { scrollTop: 10 } });
  expect(edge).toHaveAttribute("data-scrolled", "true");

  fireEvent.scroll(scroller, { target: { scrollTop: 0 } });
  expect(edge).toHaveAttribute("data-scrolled", "false");
});
