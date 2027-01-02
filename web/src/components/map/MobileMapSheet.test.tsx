/**
 * 検証するのは、選択・シートの段・横断テーマのモード・絞り込みから、どちらのシートに何を入れるかと、部品の操作をどの関数へ返すかである。
 * どの props を渡すかを決める配線は `MapCanvas.test.tsx` が、シートの段ごとに出る領域は `BottomSheet.test.tsx` が検証する。
 */

import { fireEvent, render, screen, within } from "@testing-library/react";
import type { ComponentProps } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  ERA_SLIDER_VALUES,
  getDetailValues,
  LIST_VALUES,
} from "@/components/map/__fixtures__/layout-values";
import { SPARTA } from "@/components/map/__fixtures__/map-catalog";
import MobileMapSheet from "@/components/map/MobileMapSheet";
import type { SheetStage } from "@/lib/sheet/sheet";

type SheetProps = ComponentProps<typeof MobileMapSheet>;

/** 選択が無く一覧のシートが `peek` の段のときの props に `props` を上書きした、`MobileMapSheet` を返す。 */
function toSheet(props: Partial<SheetProps>) {
  return (
    <MobileMapSheet
      listStage="peek"
      onListStageChange={() => {}}
      detailStage="half"
      onDetailStageChange={() => {}}
      isEraSliderShown={true}
      onEraSliderShownChange={() => {}}
      onTargetHeightChange={() => {}}
      eraSliderValues={ERA_SLIDER_VALUES}
      eraWindowLabel="1800年〜1900年"
      list={LIST_VALUES}
      onCrossThemeOpenChange={() => {}}
      detail={null}
      highlight={{ seriesId: null, onChange: () => {} }}
      onSelect={() => {}}
      onDeselect={() => true}
      onTagsClear={() => true}
      {...props}
    />
  );
}

/** 横断テーマのモードの一覧の値。 */
const CROSS_THEME_LIST = { ...LIST_VALUES, isCrossThemeOpen: true };

/** 地図のシリーズを選んでいるときの、一覧と詳細の props。 */
const SPARTA_SELECTION: Partial<SheetProps> = {
  list: { ...LIST_VALUES, selectedSeriesId: SPARTA.id },
  detail: getDetailValues(SPARTA),
};

/** `testId` のシートを `SheetSwap` が出しているかを返す。 */
function isSheetShown(testId: string): boolean {
  return (
    screen
      .getByTestId(testId)
      .closest("[data-sheet-swap]")
      ?.getAttribute("data-sheet-swap") === "in"
  );
}

/** 一覧のシートの中の、era スライダーを入れた領域を返す。 */
function eraRegion(): HTMLElement {
  return screen
    .getByTestId("bottom-sheet")
    .querySelector("[data-sheet-era]") as HTMLElement;
}

/** 地図の上に重ねる「絞り込みを解除」のボタンの枠を返す。 */
function clearButtonFrame(): HTMLElement {
  return document.querySelector(
    '[data-tag-filter-clear="backdrop"]',
  ) as HTMLElement;
}

beforeEach(() => {
  // jsdom は要素の scrollTo と ResizeObserver を実装していないので、何もしない代わりを置く。
  Element.prototype.scrollTo = () => {};
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe(): void {}
      disconnect(): void {}
    },
  );

  return () => vi.unstubAllGlobals();
});

describe("MobileMapSheet のシートの出し分け", () => {
  it("選択が無ければ、一覧のシートを渡された段で「シリーズ一覧」の名前で出し、詳細のシートを置かない", () => {
    render(toSheet({ listStage: "peek" }));

    const sheet = screen.getByRole("complementary", { name: "シリーズ一覧" });

    expect(sheet).toHaveAttribute("data-stage", "peek");
    expect(isSheetShown("bottom-sheet")).toBe(true);
    expect(screen.queryByTestId("detail-sheet")).toBeNull();
  });

  it("選択があれば、一覧のシートを隠し、詳細の中身を入れた詳細のシートを渡された段で出す", () => {
    render(toSheet({ ...SPARTA_SELECTION, detailStage: "half" }));

    const detailSheet = screen.getByTestId("detail-sheet");

    expect(detailSheet).toHaveAttribute("data-stage", "half");
    expect(isSheetShown("detail-sheet")).toBe(true);
    expect(isSheetShown("bottom-sheet")).toBe(false);
    expect(
      within(detailSheet).getByRole("heading", { name: SPARTA.title }),
    ).toBeInTheDocument();
    expect(
      within(detailSheet).queryByRole("region", {
        name: "地図に出ているシリーズ",
      }),
    ).toBeNull();
  });

  it("詳細の × を押すと選択を外す処理を呼び、選択が外れると一覧のシートへ戻る", () => {
    const onDeselect = vi.fn(() => true);
    const { rerender } = render(toSheet({ ...SPARTA_SELECTION, onDeselect }));

    fireEvent.click(screen.getByRole("button", { name: "選択を解除" }));
    expect(onDeselect).toHaveBeenCalledOnce();

    rerender(toSheet({ detail: null }));

    expect(isSheetShown("detail-sheet")).toBe(false);
    expect(isSheetShown("bottom-sheet")).toBe(true);
    expect(
      within(screen.getByTestId("bottom-sheet")).getByLabelText(
        "地図に出ているシリーズ",
      ),
    ).toBeInTheDocument();
  });

  it("詳細のシートは collapsed の段を持たず、一番高い段の次は peek の段へ移る", () => {
    const onDetailStageChange = vi.fn();

    render(
      toSheet({
        ...SPARTA_SELECTION,
        detailStage: "expanded",
        onDetailStageChange,
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: "シリーズの詳細" }));

    expect(onDetailStageChange).toHaveBeenCalledExactlyOnceWith("peek");
  });
});

describe("MobileMapSheet の era スライダー", () => {
  it("渡された時代区分の era スライダーを一覧のシートに入れ、出す設定のときだけ見せる", () => {
    const { rerender } = render(
      toSheet({ listStage: "half", isEraSliderShown: true }),
    );

    expect(within(eraRegion()).getByRole("slider")).toBeInTheDocument();
    expect(within(eraRegion()).getAllByText("19世紀")).not.toHaveLength(0);
    expect(eraRegion()).toHaveAttribute("data-expanded", "true");

    rerender(toSheet({ listStage: "half", isEraSliderShown: false }));

    expect(eraRegion()).toHaveAttribute("data-expanded", "false");
  });

  it("選択中だけ、era スライダーの見出しに「歴史上の位置」を置く", () => {
    const { rerender } = render(toSheet({}));

    expect(within(eraRegion()).queryByText("歴史上の位置")).toBeNull();

    rerender(toSheet(SPARTA_SELECTION));

    expect(within(eraRegion()).getByText("歴史上の位置")).toBeInTheDocument();
  });
});

describe("MobileMapSheet の横断テーマのモード", () => {
  it("モードの間は、シートに横断テーマの一覧を入れ、era スライダーを入れず領域も隠し、出し直すボタンも置かない", () => {
    render(toSheet({ listStage: "expanded", list: CROSS_THEME_LIST }));

    const sheet = screen.getByRole("complementary", { name: "横断テーマ" });

    expect(
      within(sheet).getByRole("region", { name: "横断テーマ" }),
    ).toBeInTheDocument();
    expect(within(sheet).queryByRole("slider")).toBeNull();
    expect(eraRegion()).toHaveAttribute("data-expanded", "false");
    expect(screen.queryByRole("button", { name: /時代を変える/ })).toBeNull();
  });

  it.each([
    { list: LIST_VALUES, label: /横断テーマ/, isOpen: true },
    { list: CROSS_THEME_LIST, label: /地図/, isOpen: false },
  ])(
    "取っ手の下のトグルを押すと、横断テーマを開くか（$isOpen）を返す",
    ({ list, label, isOpen }) => {
      const onCrossThemeOpenChange = vi.fn();

      render(toSheet({ list, onCrossThemeOpenChange }));

      const modeSwitch = document.querySelector(
        "[data-mode-switch]",
      ) as HTMLElement;

      fireEvent.click(within(modeSwitch).getByRole("button", { name: label }));

      expect(onCrossThemeOpenChange).toHaveBeenCalledExactlyOnceWith(isOpen);
    },
  );

  it("詳細のシートには、モードのトグルを置かない", () => {
    render(toSheet({ ...SPARTA_SELECTION, list: CROSS_THEME_LIST }));

    expect(
      screen.getByTestId("detail-sheet").querySelector("[data-mode-switch]"),
    ).toBeNull();
  });
});

describe("MobileMapSheet のタグの絞り込み", () => {
  it("peek の段の漏斗のボタンを押すと、シートを half の段へ広げてタグの列を開く", () => {
    const onListStageChange = vi.fn();
    const onTagFilterOpenChange = vi.fn();

    render(
      toSheet({
        listStage: "peek",
        list: { ...LIST_VALUES, onTagFilterOpenChange },
        onListStageChange,
      }),
    );
    fireEvent.click(
      document.querySelector(
        '[data-tag-filter-toggle="compact"]',
      ) as HTMLElement,
    );

    expect(onListStageChange).toHaveBeenCalledExactlyOnceWith("half");
    expect(onTagFilterOpenChange).toHaveBeenCalledExactlyOnceWith(true);
  });

  it.each<{ stage: SheetStage; isOpen: boolean }>([
    { stage: "half", isOpen: true },
    { stage: "half", isOpen: false },
    { stage: "expanded", isOpen: true },
    { stage: "expanded", isOpen: false },
  ])(
    "$stage の段でタグの列を開閉（$isOpen）しても、シートの段を変えない",
    ({ stage, isOpen }) => {
      const onListStageChange = vi.fn();
      const onTagFilterOpenChange = vi.fn();

      render(
        toSheet({
          listStage: stage,
          list: {
            ...LIST_VALUES,
            isTagFilterOpen: !isOpen,
            onTagFilterOpenChange,
          },
          onListStageChange,
        }),
      );
      fireEvent.click(
        document.querySelector(
          '[data-tag-filter-toggle="text"]',
        ) as HTMLElement,
      );

      expect(onTagFilterOpenChange).toHaveBeenCalledExactlyOnceWith(isOpen);
      expect(onListStageChange).not.toHaveBeenCalled();
    },
  );

  it("絞り込んだままシートを collapsed の段にしている間だけ、地図の上に解除のボタンを出し、選択中は出さない", () => {
    const list = { ...LIST_VALUES, selectedTags: ["集団"] };
    const { rerender } = render(toSheet({ listStage: "collapsed" }));

    expect(clearButtonFrame()).toHaveAttribute("data-open", "false");

    rerender(toSheet({ listStage: "collapsed", list }));
    expect(clearButtonFrame()).toHaveAttribute("data-open", "true");

    for (const listStage of ["peek", "half", "expanded"] as const) {
      rerender(toSheet({ listStage, list }));
      expect(clearButtonFrame(), listStage).toHaveAttribute(
        "data-open",
        "false",
      );
    }

    rerender(
      toSheet({
        listStage: "collapsed",
        list: { ...list, selectedSeriesId: SPARTA.id },
        detail: getDetailValues(SPARTA),
      }),
    );
    expect(clearButtonFrame()).toHaveAttribute("data-open", "false");
  });

  it("地図の上の解除のボタンを押すと、絞り込みを解除する処理を呼ぶ", () => {
    const onTagsClear = vi.fn(() => true);

    render(
      toSheet({
        listStage: "collapsed",
        list: { ...LIST_VALUES, selectedTags: ["集団"] },
        onTagsClear,
      }),
    );
    fireEvent.click(
      clearButtonFrame().querySelector("button") as HTMLButtonElement,
    );

    expect(onTagsClear).toHaveBeenCalledOnce();
  });
});

describe("MobileMapSheet のコンパス", () => {
  it.each<{ name: string; props: Partial<SheetProps>; isShown: boolean }>([
    {
      name: "一覧のシートが half の段なら出す",
      props: { listStage: "half" },
      isShown: true,
    },
    {
      name: "一覧のシートが expanded の段なら出さない",
      props: { listStage: "expanded" },
      isShown: false,
    },
    {
      name: "選択中は詳細のシートの段で決め、一覧のシートが expanded の段でも half の段の詳細なら出す",
      props: {
        ...SPARTA_SELECTION,
        listStage: "expanded",
        detailStage: "half",
      },
      isShown: true,
    },
    {
      name: "横断テーマのモードの間は出さない",
      props: { listStage: "half", list: CROSS_THEME_LIST },
      isShown: false,
    },
  ])("$name", ({ props, isShown }) => {
    render(toSheet(props));

    expect(
      screen.queryByRole("button", { name: "北を上に戻す" }) !== null,
    ).toBe(isShown);
  });
});
