/**
 * 検証するのは、渡した期間に応じた帯の位置と濃さと、期間が無いときに帯を出すかである。
 */

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import TimelineHighlightBand from "@/components/contemporary-series/TimelineHighlightBand";

/** 目盛りの左端から右端まで 100 年の枠。 */
const FRAME = { start: 1801, end: 1900 };

/** 描いた帯を返し、無ければ null を返す。 */
function queryBand(): HTMLElement | null {
  return screen.queryByTestId("timeline-highlight-band");
}

describe("TimelineHighlightBand", () => {
  it("期間を渡すと、枠の中のその期間の幅で、濃くしない帯を出す", () => {
    render(
      <TimelineHighlightBand
        range={{ start: 1811, end: 1850 }}
        frame={FRAME}
      />,
    );

    expect(queryBand()).toHaveStyle({ width: "40%" });
    expect(queryBand()).toHaveAttribute("data-visible", "true");
    expect(queryBand()).toHaveAttribute("data-narrow", "false");
  });

  it("枠の 6% に満たない短い期間を渡すと、濃くする帯を出す", () => {
    render(
      <TimelineHighlightBand
        range={{ start: 1853, end: 1854 }}
        frame={FRAME}
      />,
    );

    expect(queryBand()).toHaveAttribute("data-narrow", "true");
  });

  it("期間が無くなると、最後の期間の幅のまま見えない帯にする", () => {
    const { rerender } = render(
      <TimelineHighlightBand
        range={{ start: 1811, end: 1850 }}
        frame={FRAME}
      />,
    );

    rerender(<TimelineHighlightBand range={null} frame={FRAME} />);

    expect(queryBand()).toHaveStyle({ width: "40%" });
    expect(queryBand()).toHaveAttribute("data-visible", "false");
  });

  it("一度も期間を渡していなければ、帯を描かない", () => {
    render(<TimelineHighlightBand range={null} frame={FRAME} />);

    expect(queryBand()).toBeNull();
  });
});
