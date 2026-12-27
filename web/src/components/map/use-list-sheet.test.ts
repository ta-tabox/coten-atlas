import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useListSheet } from "@/components/map/use-list-sheet";

/** 横断テーマのモードか（`isCrossThemeOpen`）を渡してフックを描画し、`rerender` でモードを切り替えられる結果を返す。 */
function renderListSheet(isCrossThemeOpen: boolean) {
  return renderHook((isOpen: boolean) => useListSheet(isOpen), {
    initialProps: isCrossThemeOpen,
  });
}

describe("useListSheet", () => {
  it("初期は peek の段にして、era スライダーを出す設定にする", () => {
    const { result } = renderListSheet(false);

    expect(result.current.stage).toBe("peek");
    expect(result.current.isEraSliderShown).toBe(true);
  });

  it("expanded の段へ広げるたびに era スライダーを隠した状態から始め、half の段の出し入れとは分ける", () => {
    const { result } = renderListSheet(false);

    act(() => result.current.changeStage("expanded"));
    expect(result.current.isEraSliderShown).toBe(false);

    act(() => result.current.changeEraSliderShown(true));
    expect(result.current.isEraSliderShown).toBe(true);

    act(() => result.current.changeStage("half"));
    act(() => result.current.changeEraSliderShown(false));
    act(() => result.current.changeStage("expanded"));
    expect(result.current.isEraSliderShown).toBe(false);

    act(() => result.current.changeEraSliderShown(true));
    act(() => result.current.changeStage("half"));
    expect(result.current.isEraSliderShown).toBe(false);
  });

  it("横断テーマのモードから出ると、モードの中で段を変えていても、モードに入る前の段へ戻す", () => {
    const { result, rerender } = renderListSheet(false);

    act(() => result.current.changeStage("half"));
    rerender(true);
    expect(result.current.stage).toBe("expanded");

    act(() => result.current.changeStage("peek"));
    expect(result.current.stage).toBe("peek");

    rerender(false);
    expect(result.current.stage).toBe("half");
  });

  it("モードの中で段を変えた後に `expandCrossTheme` を呼ぶと、モードの段を expanded に戻す", () => {
    const { result } = renderListSheet(true);

    act(() => result.current.changeStage("half"));
    act(() => result.current.expandCrossTheme());

    expect(result.current.stage).toBe("expanded");
  });

  it("モードに入った状態で始めると expanded の段で開き、モードを出ると peek の段にする", () => {
    const { result, rerender } = renderListSheet(true);

    expect(result.current.stage).toBe("expanded");

    rerender(false);
    expect(result.current.stage).toBe("peek");
  });
});
