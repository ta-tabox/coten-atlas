/**
 * 検証するのは、どちらを選んでいるかの表示と、押した側が `onChange` へ何を渡すかである。
 */

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import Toggle from "@/components/toggle/Toggle";

/** 2 つ目の側を選んだ切り替えを描き、選び直しを受ける関数を返す。 */
function renderToggle() {
  const onChange = vi.fn();
  render(
    <Toggle
      variant="small"
      options={[
        { label: "左", count: null },
        { label: "右", count: 8 },
      ]}
      isSecondSelected={true}
      onChange={onChange}
    />,
  );

  return { onChange };
}

describe("Toggle", () => {
  it("件数があれば名前に添え、選んでいる側だけを押した状態にする", () => {
    renderToggle();

    expect(screen.getByRole("button", { name: /^左$/ })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    expect(screen.getByRole("button", { name: /^右\s*8$/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("選んでいない側を押すと、押した側が 2 つ目かを渡して onChange を呼ぶ", () => {
    const { onChange } = renderToggle();

    fireEvent.click(screen.getByRole("button", { name: "左" }));

    expect(onChange).toHaveBeenCalledExactlyOnceWith(false);
  });

  it("選んでいる側を押しても、onChange を呼ばない", () => {
    const { onChange } = renderToggle();

    fireEvent.click(screen.getByRole("button", { name: /右/ }));

    expect(onChange).not.toHaveBeenCalled();
  });
});
