/**
 * 検証するのは、段ごとに出る領域と、取っ手と中身のタップ・キーボード・ドラッグが段の変更として返ること、era スライダーの出し入れである。
 */

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import BottomSheet from "@/components/bottom-sheet/BottomSheet";
import SheetSwap from "@/components/bottom-sheet/SheetSwap";
import {
  DETAIL_SHEET_STAGES,
  SHEET_STAGES,
  type SheetStage,
} from "@/lib/sheet/sheet";

/** シートを押す指の、縦の位置 `clientY` と横の位置 `clientX`。 */
function pointerAt(clientY: number, clientX = 100) {
  return { pointerId: 1, isPrimary: true, button: 0, clientX, clientY };
}

/** jsdom はレイアウトを持たないので、ドラッグを始めたときのシートの高さとして返す値（px）。 */
const HALF_HEIGHT_PX = 400;

/** `performance.now()` が呼ばれるたびに進める時間（ms）。 */
let msPerMove = 500;

/** jsdom に無い ResizeObserver の代わりに、見始めた時点で一度だけ大きさの変化を知らせる。 */
class ResizeObserverOnObserve {
  constructor(private readonly callback: () => void) {}

  /** 見始めた時点で、大きさが変わったことを一度だけ知らせる。 */
  observe(): void {
    this.callback();
  }

  /** 知らせは `observe` の一度だけなので、見るのをやめるときは何もしない。 */
  disconnect(): void {}
}

beforeEach(() => {
  // jsdom は setPointerCapture を実装していないので、何もしない関数を置く。
  Element.prototype.setPointerCapture = () => {};
  vi.stubGlobal("ResizeObserver", ResizeObserverOnObserve);
  document.documentElement.style.removeProperty("--sheet-height");
  vi.stubGlobal("innerHeight", 800);

  // 指の動きの間隔を既定で長くし、離したときの速さを 0 にする。
  let now = 0;
  msPerMove = 500;
  vi.spyOn(performance, "now").mockImplementation(() => {
    now += msPerMove;

    return now;
  });

  // jsdom の矩形は高さが 0 なので、ドラッグで直に書いた高さか、書いていなければ half の段の高さを返す。
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
    function (this: HTMLElement) {
      const height = this.style.height.endsWith("px")
        ? Number.parseFloat(this.style.height)
        : HALF_HEIGHT_PX;

      return { height } as DOMRect;
    },
  );
});

/** `stage` の段のシートを描き、段の変更と era スライダーの出し入れを受ける関数を返す。 */
function renderSheet(
  stage: SheetStage,
  {
    isEraSliderShown = true,
    hasRestoreEraSliderButton = true,
    stages = SHEET_STAGES,
  }: {
    isEraSliderShown?: boolean;
    hasRestoreEraSliderButton?: boolean;
    stages?: readonly SheetStage[];
  } = {},
) {
  const onStageChange = vi.fn();
  const onEraSliderShownChange = vi.fn();
  const onTargetHeightChange = vi.fn();

  render(
    <BottomSheet
      stage={stage}
      stages={stages}
      onStageChange={onStageChange}
      label="一覧"
      testId="bottom-sheet"
      modeSwitch={<div data-mode-switch>切り替え</div>}
      lowStageAction={<button type="button">絞り込む</button>}
      tagFilter={<div data-tag-filter-drawer>タグ</div>}
      eraSlider={{
        slider: <p>スライダー</p>,
        windowLabel: "前463年〜213年",
        isShown: isEraSliderShown,
        onShownChange: onEraSliderShownChange,
        hasRestoreButton: hasRestoreEraSliderButton,
      }}
      onTargetHeightChange={onTargetHeightChange}
    >
      <p>中身</p>
      <button type="button">行</button>
    </BottomSheet>,
  );

  return { onStageChange, onEraSliderShownChange, onTargetHeightChange };
}

/** 取っ手の行を返す。 */
function handleRow(): HTMLElement {
  return screen.getByTestId("bottom-sheet-handle");
}

/**
 * `text` を持つ要素を入れたシートの領域が、操作できない設定（`inert`）かを返す。
 * jsdom は CSS を読まないので、見えるかでなく、領域の設定で見る。
 */
function isRegionHidden(text: string): boolean {
  return screen.getByText(text).closest("[inert]") !== null;
}

/** era スライダーを入れた領域が隠れる設定か。 */
function isEraHidden(): boolean {
  return isRegionHidden("スライダー");
}

/** 一覧か詳細カードを入れた領域が隠れる設定か。 */
function isBodyHidden(): boolean {
  return isRegionHidden("中身");
}

describe("BottomSheet の段ごとの表示", () => {
  it("collapsed の段では、era スライダーも中身も隠す", () => {
    renderSheet("collapsed");

    expect(isEraHidden()).toBe(true);
    expect(isBodyHidden()).toBe(true);
  });

  it("collapsed の段では一覧の切り替えを隠し、ほかの段では出す", () => {
    for (const stage of SHEET_STAGES) {
      renderSheet(stage);

      expect(isRegionHidden("切り替え"), stage).toBe(stage === "collapsed");

      cleanup();
    }
  });

  it("peek の段では見出しの行に低い段のボタンを出してタグの絞り込みの区画を隠し、half と expanded の段では入れ替える", () => {
    renderSheet("peek");
    expect(isRegionHidden("絞り込む")).toBe(false);
    expect(isRegionHidden("タグ")).toBe(true);
    cleanup();

    for (const stage of ["half", "expanded"] as const) {
      renderSheet(stage);

      expect(screen.queryByText("絞り込む"), stage).toBeNull();
      expect(isRegionHidden("タグ"), stage).toBe(false);

      cleanup();
    }
  });

  it("peek の段では、中身を隠して era スライダーを出す", () => {
    renderSheet("peek", { isEraSliderShown: false });

    expect(isEraHidden()).toBe(false);
    expect(isBodyHidden()).toBe(true);
  });

  it.each(["half", "expanded"] as const)(
    "%s の段では、中身を出し、era スライダーは出す設定のときだけ出す",
    (stage) => {
      for (const isEraSliderShown of [true, false]) {
        renderSheet(stage, { isEraSliderShown });

        expect(isBodyHidden()).toBe(false);
        expect(isEraHidden()).toBe(!isEraSliderShown);

        cleanup();
      }
    },
  );
});

describe("BottomSheet の era スライダーの出し入れ", () => {
  it.each(["half", "expanded"] as const)(
    "%s の段で era スライダーを出していないとき、「時代を変える」ボタンを押すと、出す設定を返す",
    (stage) => {
      const { onEraSliderShownChange } = renderSheet(stage, {
        isEraSliderShown: false,
      });

      fireEvent.click(screen.getByRole("button", { name: /時代を変える/ }));

      expect(onEraSliderShownChange).toHaveBeenCalledExactlyOnceWith(true);
    },
  );

  it("見出しの行へ出し直すボタンを出さない設定なら、half の段で era スライダーを隠しても「時代を変える」ボタンを出さない", () => {
    renderSheet("half", {
      isEraSliderShown: false,
      hasRestoreEraSliderButton: false,
    });

    expect(screen.queryByRole("button", { name: /時代を変える/ })).toBeNull();
  });

  it("「時代を変える」ボタンに、カレントウィンドウの年の範囲を表示する", () => {
    renderSheet("half", { isEraSliderShown: false });

    expect(
      screen.getByRole("button", { name: /時代を変える/ }),
    ).toHaveTextContent("前463年〜213年");
  });

  it("era スライダーを出しているときは「時代を変える」ボタンを出さない", () => {
    renderSheet("half");

    expect(screen.queryByRole("button", { name: /時代を変える/ })).toBeNull();
  });

  it("「時代を変える」ボタンを押しても、取っ手のタップとして段を移さない", () => {
    const { onStageChange } = renderSheet("half", { isEraSliderShown: false });
    const button = screen.getByRole("button", { name: /時代を変える/ });

    fireEvent.pointerDown(button, pointerAt(40));
    fireEvent.pointerUp(button, pointerAt(40));

    expect(onStageChange).not.toHaveBeenCalled();
  });

  it("peek の段では、「時代を変える」ボタンを出さない", () => {
    renderSheet("peek", { isEraSliderShown: false });

    expect(screen.queryByRole("button", { name: /時代を変える/ })).toBeNull();
  });
});

/** シートを `from` から `to` まで縦に動かして離す。 */
function dragSheet(from: number, to: number): void {
  const sheet = screen.getByTestId("bottom-sheet");

  fireEvent.pointerDown(screen.getByText("中身"), pointerAt(from));
  fireEvent.pointerMove(sheet, pointerAt((from + to) / 2));
  fireEvent.pointerMove(sheet, pointerAt(to));
  fireEvent.pointerUp(sheet, pointerAt(to));
}

/** `target` を動かさずに押して離す。 */
function tap(target: HTMLElement): void {
  fireEvent.pointerDown(target, pointerAt(500));
  fireEvent.pointerUp(target, pointerAt(500));
}

describe("BottomSheet のタップ", () => {
  it("peek と half の段で取っ手をタップすると、expanded の段を返す", () => {
    for (const stage of ["peek", "half"] as const) {
      const { onStageChange } = renderSheet(stage);

      tap(handleRow());

      expect(onStageChange).toHaveBeenCalledExactlyOnceWith("expanded");

      cleanup();
    }
  });

  it("expanded の段で取っ手をタップすると、half の段を返す", () => {
    const { onStageChange } = renderSheet("expanded");

    tap(handleRow());

    expect(onStageChange).toHaveBeenCalledExactlyOnceWith("half");
  });

  it("collapsed の段で取っ手をタップすると、peek の段を返す", () => {
    const { onStageChange } = renderSheet("collapsed");

    tap(handleRow());

    expect(onStageChange).toHaveBeenCalledExactlyOnceWith("peek");
  });

  it("peek と half の段で、押せる要素でない中身をタップすると、expanded の段を返す", () => {
    for (const stage of ["peek", "half"] as const) {
      const { onStageChange } = renderSheet(stage);

      tap(screen.getByText("中身"));

      expect(onStageChange).toHaveBeenCalledExactlyOnceWith("expanded");

      cleanup();
    }
  });

  it("中身の中の押せる要素と era スライダーの上をタップしても、段を移さない", () => {
    const { onStageChange } = renderSheet("half");

    tap(screen.getByRole("button", { name: "行" }));
    tap(screen.getByText("スライダー"));

    expect(onStageChange).not.toHaveBeenCalled();
  });

  it("一覧の切り替えとタグの列の、ボタンの間の隙間をタップしても、段を移さない", () => {
    const { onStageChange } = renderSheet("peek");

    tap(screen.getByText("切り替え"));
    tap(screen.getByText("タグ"));

    expect(onStageChange).not.toHaveBeenCalled();
  });

  it("expanded の段で中身をタップしても、段を移さない", () => {
    const { onStageChange } = renderSheet("expanded");

    tap(screen.getByText("中身"));

    expect(onStageChange).not.toHaveBeenCalled();
  });

  it("キーボードで取っ手のボタンを押すと、次の段を返す", () => {
    const { onStageChange } = renderSheet("peek");

    fireEvent.click(screen.getByRole("button", { name: "一覧" }));

    expect(onStageChange).toHaveBeenCalledExactlyOnceWith("half");
  });

  it("collapsed の段を持たないシートで、expanded の段からキーボードで取っ手のボタンを押すと、peek の段を返す", () => {
    const { onStageChange } = renderSheet("expanded", {
      stages: DETAIL_SHEET_STAGES,
    });

    fireEvent.click(screen.getByRole("button", { name: "一覧" }));

    expect(onStageChange).toHaveBeenCalledExactlyOnceWith("peek");
  });

  it("ポインタの操作で起きた click は、タップの処理と重ねて段を移さない", () => {
    const { onStageChange } = renderSheet("peek");

    fireEvent.click(screen.getByRole("button", { name: "一覧" }), {
      detail: 1,
    });

    expect(onStageChange).not.toHaveBeenCalled();
  });
});

describe("BottomSheet のドラッグ", () => {
  it("half の段で中身を上へゆっくり動かして離すと、離した高さに最も近い expanded の段を返す", () => {
    const { onStageChange } = renderSheet("half");

    dragSheet(400, 120);

    expect(onStageChange).toHaveBeenCalledExactlyOnceWith("expanded");
  });

  it("half の段で中身を少しだけ下へ動かして離すと、最も近い half の段へ戻す", () => {
    const { onStageChange } = renderSheet("half");

    dragSheet(400, 440);

    expect(onStageChange).toHaveBeenCalledExactlyOnceWith("half");
  });

  it("half の段で中身を上へ少しだけ速く動かして離すと、隣の expanded の段を返す", () => {
    const { onStageChange } = renderSheet("half");
    msPerMove = 10;

    dragSheet(400, 380);

    expect(onStageChange).toHaveBeenCalledExactlyOnceWith("expanded");
  });

  it("collapsed の段を持たないシートを下げきって離しても、peek の段で止まる", () => {
    const { onStageChange } = renderSheet("half", {
      stages: DETAIL_SHEET_STAGES,
    });

    dragSheet(400, 790);

    expect(onStageChange).toHaveBeenCalledExactlyOnceWith("peek");
  });

  it("ドラッグの間は、シートの高さを指の位置に合わせる", () => {
    renderSheet("half");
    const sheet = screen.getByTestId("bottom-sheet");

    fireEvent.pointerDown(screen.getByText("中身"), pointerAt(400));
    fireEvent.pointerMove(sheet, pointerAt(350));

    expect(sheet.style.height).toBe("450px");
    expect(sheet).toHaveAttribute("data-dragging", "true");
  });

  it("指が最初に横へ動いたら、シートを動かさない", () => {
    const { onStageChange } = renderSheet("half");
    const sheet = screen.getByTestId("bottom-sheet");

    fireEvent.pointerDown(screen.getByText("中身"), pointerAt(400, 100));
    fireEvent.pointerMove(sheet, pointerAt(398, 160));
    fireEvent.pointerMove(sheet, pointerAt(200, 160));
    fireEvent.pointerUp(sheet, pointerAt(200, 160));

    expect(onStageChange).not.toHaveBeenCalled();
  });

  it("マウスで era スライダーを押して縦へ動かしても、シートを動かさない", () => {
    const { onStageChange } = renderSheet("peek");
    const sheet = screen.getByTestId("bottom-sheet");
    const slider = screen.getByText("スライダー");

    fireEvent.pointerDown(slider, { ...pointerAt(400), pointerType: "mouse" });
    fireEvent.pointerMove(sheet, { ...pointerAt(300), pointerType: "mouse" });
    fireEvent.pointerUp(sheet, { ...pointerAt(300), pointerType: "mouse" });

    expect(sheet).not.toHaveAttribute("data-dragging");
    expect(onStageChange).not.toHaveBeenCalled();
  });

  it("指で era スライダーを押して縦へ動かすと、シートを動かす", () => {
    renderSheet("peek");
    const sheet = screen.getByTestId("bottom-sheet");
    const slider = screen.getByText("スライダー");

    fireEvent.pointerDown(slider, { ...pointerAt(400), pointerType: "touch" });
    fireEvent.pointerMove(sheet, { ...pointerAt(300), pointerType: "touch" });

    expect(sheet).toHaveAttribute("data-dragging", "true");
  });

  it("expanded の段で中身を上へ動かすと、シートを動かさず中身のスクロールに任せる", () => {
    const { onStageChange } = renderSheet("expanded");

    dragSheet(400, 200);

    expect(onStageChange).not.toHaveBeenCalled();
  });

  it("expanded の段で中身が先頭にあるとき、下へ動かすとシートを下げる", () => {
    const { onStageChange } = renderSheet("expanded");

    dragSheet(100, 220);

    expect(onStageChange).toHaveBeenCalledExactlyOnceWith("half");
  });
});

describe("BottomSheet の目標の高さ", () => {
  it("half の段では、画面の高さの半分を渡す", () => {
    vi.stubGlobal("innerHeight", 800);

    const { onTargetHeightChange } = renderSheet("half");

    expect(onTargetHeightChange).toHaveBeenLastCalledWith(400);
  });

  it("expanded の段では、画面の高さから上端に残す高さを引いた高さを渡す", () => {
    vi.stubGlobal("innerHeight", 800);

    const { onTargetHeightChange } = renderSheet("expanded");

    expect(onTargetHeightChange).toHaveBeenLastCalledWith(712);
  });
});

describe("BottomSheet の出典表記の位置", () => {
  it("出しているシートは、シートの高さをルート要素の --sheet-height に書く", () => {
    renderSheet("half");

    expect(
      document.documentElement.style.getPropertyValue("--sheet-height"),
    ).toBe(`${HALF_HEIGHT_PX}px`);
  });

  it("SheetSwap が隠しているシートは、段にかかわらず、前に出していたシートの高さ（`--sheet-height`）を取る", () => {
    render(
      <SheetSwap isShown={false} layer="over">
        <BottomSheet
          stage="expanded"
          stages={SHEET_STAGES}
          onStageChange={vi.fn()}
          label="詳細"
          testId="detail-sheet"
          modeSwitch={null}
          eraSlider={null}
          onTargetHeightChange={vi.fn()}
        >
          <p>中身</p>
        </BottomSheet>
      </SheetSwap>,
    );

    expect(screen.getByTestId("detail-sheet").style.height).toBe(
      "var(--sheet-height, 0px)",
    );
  });

  it("SheetSwap が隠しているシートは、--sheet-height も目標の高さも書かない", () => {
    const onTargetHeightChange = vi.fn();

    render(
      <SheetSwap isShown={false} layer="under">
        <BottomSheet
          stage="half"
          stages={SHEET_STAGES}
          onStageChange={vi.fn()}
          label="一覧"
          testId="bottom-sheet"
          modeSwitch={null}
          eraSlider={null}
          onTargetHeightChange={onTargetHeightChange}
        >
          <p>中身</p>
        </BottomSheet>
      </SheetSwap>,
    );

    expect(
      document.documentElement.style.getPropertyValue("--sheet-height"),
    ).toBe("");
    expect(onTargetHeightChange).not.toHaveBeenCalled();
  });
});
