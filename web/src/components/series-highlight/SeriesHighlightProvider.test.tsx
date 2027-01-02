import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import SeriesHighlightProvider from "@/components/series-highlight/SeriesHighlightProvider";
import { useSeriesHighlight } from "@/components/series-highlight/use-series-highlight";

/** 押すとスパルタを指すボタン。 */
function Writer() {
  const { setHighlightedSeriesId } = useSeriesHighlight();

  return (
    <button type="button" onClick={() => setHighlightedSeriesId("sparta")}>
      指す
    </button>
  );
}

/** 指しているシリーズの id を出す。 */
function Reader() {
  return <output>{useSeriesHighlight().highlightedSeriesId}</output>;
}

it("一つの部品が指したシリーズを、離れた別の部品が読める", () => {
  render(
    <SeriesHighlightProvider>
      <Writer />
      <Reader />
    </SeriesHighlightProvider>,
  );

  expect(screen.getByRole("status").textContent).toBe("");

  fireEvent.click(screen.getByRole("button"));

  expect(screen.getByRole("status").textContent).toBe("sparta");
});
