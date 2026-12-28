/**
 * 別タブで開くリンクの部品（`NewTabLink`）の単体テストを置く。
 * 検証するのは、押した反応の属性が付いて外れることと、ブラウザがリンクを開く動作を止めないことである。
 *
 * 属性が付いた後の色と動きは、`tests/e2e/link/new-tab-link.spec.ts` が持つ。
 */

import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import NewTabLink from "@/components/link/NewTabLink";

it("押すと反応の属性を付け、動きが終わると外し、リンクを開く動作は止めない", () => {
  render(<NewTabLink href="https://example.com/">外部</NewTabLink>);
  const link = screen.getByRole("link");

  expect(link).not.toHaveAttribute("data-press-flash");

  // `fireEvent` は、`preventDefault` が呼ばれると false を返す。
  expect(fireEvent.click(link)).toBe(true);
  expect(link).toHaveAttribute("data-press-flash");

  fireEvent.animationEnd(link);

  expect(link).not.toHaveAttribute("data-press-flash");
});

it("動きが取り消されても、反応の属性を外す", () => {
  render(<NewTabLink href="https://example.com/">外部</NewTabLink>);
  const link = screen.getByRole("link");

  fireEvent.click(link);
  fireEvent(link, new Event("animationcancel"));

  expect(link).not.toHaveAttribute("data-press-flash");
});

it("中の要素の動きが終わっても、反応の属性を外さない", () => {
  render(
    <NewTabLink href="https://example.com/">
      <span>外部</span>
    </NewTabLink>,
  );
  const link = screen.getByRole("link");

  fireEvent.click(link);
  fireEvent.animationEnd(screen.getByText("外部"));

  expect(link).toHaveAttribute("data-press-flash");
});
