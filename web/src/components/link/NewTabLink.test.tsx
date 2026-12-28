/**
 * 別タブで開くリンクの部品（`NewTabLink`）の単体テストを置く。
 * 検証するのは、波と `data-pressed` が付いて外れることと、ブラウザがリンクを開く動作を止めないことである。
 *
 * 属性が付いた後の見た目は、`tests/e2e/link/new-tab-link.spec.ts` が持つ。
 */

import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import NewTabLink, { PRESSED_MS } from "@/components/link/NewTabLink";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("押すと波と `data-pressed` を付け、`PRESSED_MS` が過ぎると両方を外し、リンクを開く動作は止めない", () => {
  vi.useFakeTimers();
  render(<NewTabLink href="https://example.com/">外部</NewTabLink>);
  const link = screen.getByRole("link");

  expect(link).not.toHaveAttribute("data-pressed");

  // `fireEvent` は、`preventDefault` が呼ばれると false を返す。
  expect(fireEvent.click(link)).toBe(true);
  expect(link).toHaveAttribute("data-pressed");
  expect(link.querySelector("[data-press-ripple]")).not.toBeNull();

  act(() => vi.advanceTimersByTime(PRESSED_MS));

  expect(link).not.toHaveAttribute("data-pressed");
  expect(link.querySelector("[data-press-ripple]")).toBeNull();
});

it("動きを減らす設定では、波を出さず `data-pressed` だけを付ける", () => {
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({ matches: true })),
  );
  render(<NewTabLink href="https://example.com/">外部</NewTabLink>);
  const link = screen.getByRole("link");

  fireEvent.click(link);

  expect(link).toHaveAttribute("data-pressed");
  expect(link.querySelector("[data-press-ripple]")).toBeNull();
});
