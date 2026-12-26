/**
 * 検証するのは、選択・横断テーマのモード・シートの段・詳細カードの開閉が、どの操作でどう一緒に変わるかである。
 * 選択中のシリーズの id は `useUrlState` が持つので、代わりに state で持つ。
 */

import { act, renderHook } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import {
  OKANE,
  OVERLAPPING_SERIES,
  SPARTA,
} from "@/components/map/__fixtures__/map-catalog";
import { useMapSelection } from "@/components/map/use-map-selection";

/** 画面の幅（`isDesktop`）と最初に選択中のシリーズの id を渡してフックを描画し、フックが返す値を読む参照を返す。 */
function renderMapSelection({
  isDesktop,
  initialSeriesId = null,
}: {
  isDesktop: boolean;
  initialSeriesId?: string | null;
}) {
  const { result } = renderHook(() => {
    const [selectedSeriesId, setSelectedSeriesId] = useState(initialSeriesId);

    return useMapSelection({
      seriesList: OVERLAPPING_SERIES,
      isDesktop,
      selectedSeriesId,
      setSelectedSeriesId,
    });
  });

  return result;
}

describe("useMapSelection の選択", () => {
  it("選択なしで始め、シリーズを選ぶとそのシリーズを返し、選択を外すと null に戻す", () => {
    const result = renderMapSelection({ isDesktop: true });

    expect(result.current.selectedSeries).toBeNull();

    act(() => result.current.select("sparta"));
    expect(result.current.selectedSeries).toBe(SPARTA);

    act(() => result.current.deselect());
    expect(result.current.selectedSeries).toBeNull();
  });

  it("位置なしのシリーズを選ぶと横断テーマのモードに入り、代表点を持つシリーズを選ぶとモードから出る", () => {
    const result = renderMapSelection({
      isDesktop: true,
      initialSeriesId: "sparta",
    });

    expect(result.current.isCrossThemeOpen).toBe(false);

    act(() => result.current.select("okane-no-rekishi"));
    expect(result.current.selectedSeries).toBe(OKANE);
    expect(result.current.isCrossThemeOpen).toBe(true);

    act(() => result.current.select("sparta"));
    expect(result.current.selectedSeries).toBe(SPARTA);
    expect(result.current.isCrossThemeOpen).toBe(false);
  });
});

describe("useMapSelection のデスクトップの幅の詳細カード", () => {
  it("詳細カードを閉じても選択を外さず、同じシリーズを選び直すとカードを開き直す", () => {
    const result = renderMapSelection({ isDesktop: true });

    act(() => result.current.select("sparta"));
    act(() => result.current.changeDetailCardOpen(false));

    expect(result.current.isDetailCardOpen).toBe(false);
    expect(result.current.selectedSeries).toBe(SPARTA);

    act(() => result.current.select("sparta"));

    expect(result.current.isDetailCardOpen).toBe(true);
  });

  it("詳細カードを閉じて選択を外した後にシリーズを選ぶと、カードを開き直す", () => {
    const result = renderMapSelection({ isDesktop: true });

    act(() => result.current.select("sparta"));
    act(() => result.current.changeDetailCardOpen(false));
    act(() => result.current.deselect());
    act(() => result.current.select("sparta"));

    expect(result.current.isDetailCardOpen).toBe(true);
  });
});

describe("useMapSelection のスマホの幅のシートの段", () => {
  it("シリーズを選択中にして始めると、詳細のシートを half の段に、一覧のシートを peek の段にする", () => {
    const result = renderMapSelection({
      isDesktop: false,
      initialSeriesId: "sparta",
    });

    expect(result.current.detailSheetStage).toBe("half");
    expect(result.current.listSheet.stage).toBe("peek");
  });

  it("シリーズを選ぶと、詳細のシートを half の段にし、一覧のシートの段は変えない", () => {
    const result = renderMapSelection({ isDesktop: false });

    act(() => result.current.select("sparta"));

    expect(result.current.detailSheetStage).toBe("half");
    expect(result.current.listSheet.stage).toBe("peek");
  });

  it("expanded の段の一覧からシリーズを選び、詳細のシートの段を変えてから選択を外すと、一覧のシートは expanded の段のまま戻る", () => {
    const result = renderMapSelection({ isDesktop: false });

    act(() => result.current.listSheet.changeStage("expanded"));
    act(() => result.current.select("sparta"));

    expect(result.current.detailSheetStage).toBe("half");

    act(() => result.current.changeDetailSheetStage("peek"));
    act(() => result.current.deselect());

    expect(result.current.listSheet.stage).toBe("expanded");
  });

  it("詳細のシートの段を変えた後にシリーズを選ぶと、詳細のシートを half の段に戻す", () => {
    const result = renderMapSelection({ isDesktop: false });

    act(() => result.current.select("sparta"));
    act(() => result.current.changeDetailSheetStage("peek"));
    act(() => result.current.select("athens"));

    expect(result.current.detailSheetStage).toBe("half");
  });
});

describe("useMapSelection の横断テーマのモード", () => {
  it("位置なしのシリーズを選択中にして始めると、モードに入った状態にして一覧のシートを expanded の段にし、モードを出ると peek の段にする", () => {
    const result = renderMapSelection({
      isDesktop: false,
      initialSeriesId: "okane-no-rekishi",
    });

    expect(result.current.isCrossThemeOpen).toBe(true);
    expect(result.current.selectedSeries).toBe(OKANE);
    expect(result.current.listSheet.stage).toBe("expanded");

    act(() => result.current.changeCrossThemeOpen(false));

    expect(result.current.listSheet.stage).toBe("peek");
  });

  it("地図のシリーズを選んでいる間にモードに入ると、選択を外す", () => {
    const result = renderMapSelection({ isDesktop: true });

    act(() => result.current.select("sparta"));
    act(() => result.current.changeCrossThemeOpen(true));

    expect(result.current.isCrossThemeOpen).toBe(true);
    expect(result.current.selectedSeries).toBeNull();
  });

  it("モードの中で位置なしのシリーズを選んでから選択を外しても、モードと一覧のシートの expanded の段を保つ", () => {
    const result = renderMapSelection({ isDesktop: false });

    act(() => result.current.changeCrossThemeOpen(true));
    act(() => result.current.select("okane-no-rekishi"));

    expect(result.current.isCrossThemeOpen).toBe(true);
    expect(result.current.listSheet.stage).toBe("expanded");

    act(() => result.current.deselect());

    expect(result.current.selectedSeries).toBeNull();
    expect(result.current.isCrossThemeOpen).toBe(true);
    expect(result.current.listSheet.stage).toBe("expanded");
  });

  it("モードの中で変えた一覧のシートの段は、位置なしのシリーズを選んでも変えない", () => {
    const result = renderMapSelection({ isDesktop: false });

    act(() => result.current.changeCrossThemeOpen(true));
    act(() => result.current.listSheet.changeStage("half"));
    act(() => result.current.select("okane-no-rekishi"));

    expect(result.current.listSheet.stage).toBe("half");
  });

  it("モードから出ると、選択を外し、モードの中で段を変えていても、一覧のシートをモードに入る前の段へ戻す", () => {
    const result = renderMapSelection({ isDesktop: false });

    act(() => result.current.listSheet.changeStage("half"));
    act(() => result.current.changeCrossThemeOpen(true));
    act(() => result.current.listSheet.changeStage("peek"));
    act(() => result.current.select("okane-no-rekishi"));
    act(() => result.current.changeCrossThemeOpen(false));

    expect(result.current.selectedSeries).toBeNull();
    expect(result.current.listSheet.stage).toBe("half");
  });

  it("モードの中で段を変えてから出て入り直すと、一覧のシートを expanded の段にする", () => {
    const result = renderMapSelection({ isDesktop: false });

    act(() => result.current.changeCrossThemeOpen(true));
    act(() => result.current.listSheet.changeStage("half"));
    act(() => result.current.changeCrossThemeOpen(false));
    act(() => result.current.changeCrossThemeOpen(true));

    expect(result.current.listSheet.stage).toBe("expanded");
  });
});
