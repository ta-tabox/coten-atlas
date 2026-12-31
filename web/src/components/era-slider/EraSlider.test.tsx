/**
 * 検証するのは、props の位置から何が表示され、拡大の切り替え・指の操作・キーボードの操作で何が返るかである。
 * 位置を保持して地図のレイヤへ渡す配線は `MapCanvas.test.tsx` が検証する。
 *
 * jsdom はレイアウトを持たないので、ポインタの操作のテストはトラックの矩形を横の座標 100 から幅 700 に固定する。
 * 幅 700 は 7 つの era の 700 目盛りに合わせてあり、全体を映すトラックでは 1px が 1 目盛りに当たる。
 */

import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import EraSlider from "@/components/era-slider/EraSlider";
import { ERA_END_PRESENT, type EraList } from "@/lib/schema/era";

const ERAS: EraList = [
  { id: "prehistory", label: "先史", start: -10000, end: -800 },
  { id: "ancient", label: "古代", start: -800, end: 550 },
  { id: "medieval", label: "中世", start: 550, end: 1450 },
  { id: "earlymodern", label: "近世", start: 1450, end: 1800 },
  { id: "modern19", label: "19世紀", start: 1800, end: 1900 },
  { id: "modern20a", label: "〜WWII", start: 1900, end: 1945 },
  { id: "modern20b", label: "戦後", start: 1945, end: ERA_END_PRESENT },
];

const PRESENT_END = 2026;

/** 位置 4.5/7 は、5 つ目の「19世紀」の区間の中央に当たる。 */
const MODERN19_CENTER = 4.5 / 7;

const TRACK_LEFT = 100;
const TRACK_WIDTH = 700;

const ZOOM_LABEL = "表示範囲を拡大して細かく調整する";

/** `position` を指す EraSlider を描画し、再描画と、位置の変更を受ける関数を返す。 */
function renderAt(position: number, zoomedEraCount = 2) {
  const onPositionChange = vi.fn();
  const view = render(
    <EraSlider
      lockedWindow={null}
      eras={ERAS}
      presentEnd={PRESENT_END}
      position={position}
      onPositionChange={onPositionChange}
      zoomedEraCount={zoomedEraCount}
      onClose={null}
      selectionHeading={null}
      selectionAction={null}
    />,
  );

  return {
    onPositionChange,
    moveTo: (next: number) =>
      view.rerender(
        <EraSlider
          lockedWindow={null}
          eras={ERAS}
          presentEnd={PRESENT_END}
          position={next}
          onPositionChange={onPositionChange}
          zoomedEraCount={zoomedEraCount}
          onClose={null}
          selectionHeading={null}
          selectionAction={null}
        />,
      ),
  };
}

/** 描画されたトラックの要素を、矩形を横の座標 `TRACK_LEFT` から幅 `TRACK_WIDTH` に固定して返す。 */
function laidOutTrack(): HTMLElement {
  const track = screen.getByTestId("era-slider-track");

  vi.spyOn(track, "getBoundingClientRect").mockReturnValue(
    new DOMRect(TRACK_LEFT, 0, TRACK_WIDTH, 46),
  );

  return track;
}

/** 横の座標 `clientX` にある、主ボタンで押すポインタのイベントの初期値を返す。 */
function primaryPointerAt(clientX: number) {
  return { pointerId: 1, isPrimary: true, button: 0, clientX };
}

/** トラックの上の、横の位置 `clientX` と縦の位置 `clientY` を押す指。 */
function touchAt(clientX: number, clientY: number) {
  return { ...primaryPointerAt(clientX), clientY, pointerType: "touch" };
}

/** 描画された境目の年の文字を、左から順に返す。 */
function boundaryYearTexts(): (string | null)[] {
  return screen
    .getAllByTestId("era-boundary-year")
    .map((year) => year.textContent);
}

/** 先頭の era のセルが、トラックの左端から何 % の所にあるかを返す。 */
function firstCellLeftPercent(): number {
  return Number.parseFloat(screen.getAllByRole("listitem")[0].style.left);
}

/** 拡大のボタンを押す。 */
function zoomIn() {
  fireEvent.click(screen.getByRole("button", { name: ZOOM_LABEL }));
}

/** 位置を自分で持ち、押した位置の変更を受けて描き直す EraSlider の入れ物。 */
function SliderWithPosition() {
  const [position, setPosition] = useState(2.5 / 7);

  return (
    <EraSlider
      lockedWindow={null}
      eras={ERAS}
      presentEnd={PRESENT_END}
      position={position}
      onPositionChange={setPosition}
      zoomedEraCount={2}
      onClose={null}
      selectionHeading={null}
      selectionAction={null}
    />
  );
}

describe("EraSlider", () => {
  beforeAll(() => {
    // jsdom は setPointerCapture を実装していないので、トラックを押すテストのために何もしない関数を置く。
    Element.prototype.setPointerCapture = () => {};
  });

  it("era の名前を区間の順に並べる", () => {
    renderAt(MODERN19_CENTER);

    expect(
      screen.getAllByRole("listitem").map((item) => item.textContent),
    ).toEqual(["先史", "古代", "中世", "近世", "19世紀", "〜WWII", "戦後"]);
  });

  it("カレントウィンドウの中心が乗っている era だけを強調する", () => {
    renderAt(MODERN19_CENTER);

    const emphasized = screen
      .getAllByRole("listitem")
      .filter((item) => item.dataset.emphasized === "true");

    expect(emphasized.map((item) => item.textContent)).toEqual(["19世紀"]);
  });

  it("カレントウィンドウの年の範囲を表示し、読み上げの値にも使う", () => {
    renderAt(MODERN19_CENTER);

    const slider = screen.getByRole("slider", { name: "時代" });

    expect(screen.getByText(/^\d+年〜\d+年$/)).toBeInTheDocument();
    expect(slider).toHaveAttribute(
      "aria-valuetext",
      screen.getByText(/^\d+年〜\d+年$/).textContent,
    );
  });

  it("全体を映しているとき、境目の年は強調した era の始まりと終わりの 2 つだけ描く", () => {
    renderAt(MODERN19_CENTER);

    expect(boundaryYearTexts()).toEqual(["1800", "1900"]);
  });

  it("先頭の era を強調するときは、始まりの年が前10000で、終わりが前800である", () => {
    renderAt(0);

    expect(boundaryYearTexts()).toEqual(["前10000", "前800"]);
  });

  it("拡大すると、表示範囲の両端の年を境目の年として描く", () => {
    renderAt(MODERN19_CENTER);

    zoomIn();

    // 位置 4.5/7 を中央に置く範囲は 3.5/7 から 5.5/7 までで、近世の中ほど（1625）と〜WWII の中ほど（1923）に当たる。
    expect(boundaryYearTexts()).toEqual(["1625", "1923"]);
  });

  it("拡大したときに映す era の数を変えると、表示範囲の幅が変わる", () => {
    renderAt(MODERN19_CENTER, 3);

    zoomIn();

    // 位置 4.5/7 を中央に置く幅 3/7 の範囲は 3/7 から 6/7 までで、近世の始まり（1450）と戦後の始まり（1945）に当たる。
    expect(boundaryYearTexts()).toEqual(["1450", "1945"]);
  });

  it("拡大のボタンは押した状態を伝え、もう一度押すと全体へ戻る", () => {
    renderAt(MODERN19_CENTER);
    const toggle = screen.getByRole("button", { name: ZOOM_LABEL });

    expect(toggle).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    expect(boundaryYearTexts()).toEqual(["1800", "1900"]);
  });

  it("拡大していないあいだは、表示範囲をずらすボタンを押せない", () => {
    renderAt(MODERN19_CENTER);

    expect(
      screen.getByRole("button", { name: "表示範囲を過去の方向へずらす" }),
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "表示範囲を未来の方向へずらす" }),
    ).toBeDisabled();
  });

  it("拡大すると、表示範囲をずらすボタンを押せる", () => {
    renderAt(MODERN19_CENTER);

    zoomIn();

    expect(
      screen.getByRole("button", { name: "表示範囲を過去の方向へずらす" }),
    ).toBeEnabled();
    expect(
      screen.getByRole("button", { name: "表示範囲を未来の方向へずらす" }),
    ).toBeEnabled();
  });

  it("表示範囲が過去の端にあるとき、過去へずらすボタンだけ押せない", () => {
    renderAt(0);

    zoomIn();

    expect(
      screen.getByRole("button", { name: "表示範囲を過去の方向へずらす" }),
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "表示範囲を未来の方向へずらす" }),
    ).toBeEnabled();
  });

  it("未来へずらすと、era のセルが左へ動き、位置は変わらない", () => {
    const { onPositionChange } = renderAt(MODERN19_CENTER);
    zoomIn();
    const before = firstCellLeftPercent();

    fireEvent.click(
      screen.getByRole("button", { name: "表示範囲を未来の方向へずらす" }),
    );

    expect(firstCellLeftPercent()).toBeLessThan(before);
    expect(onPositionChange).not.toHaveBeenCalled();
  });

  it("表示範囲をずらしてカレントウィンドウが範囲の外へ出たとき、つまみを隠す", () => {
    renderAt(MODERN19_CENTER);
    zoomIn();
    const next = screen.getByRole("button", {
      name: "表示範囲を未来の方向へずらす",
    });

    expect(screen.getByTestId("era-slider-thumb")).toHaveAttribute(
      "data-visible",
      "true",
    );

    for (let count = 0; count < 4; count += 1) {
      fireEvent.click(next);
    }

    expect(screen.getByTestId("era-slider-thumb")).not.toHaveAttribute(
      "data-visible",
    );
    expect(next).toBeDisabled();
  });

  it("拡大中に位置が外から動いてカレントウィンドウが範囲の外へ出たら、範囲が窓を追う", () => {
    const { moveTo } = renderAt(MODERN19_CENTER);
    zoomIn();
    const before = firstCellLeftPercent();

    moveTo(0.1);

    expect(firstCellLeftPercent()).toBeGreaterThan(before);
  });

  it("トラックを押すと、押した横の位置を 0..1 の位置に直して onPositionChange へ渡す", () => {
    const { onPositionChange } = renderAt(0);

    fireEvent.pointerDown(laidOutTrack(), primaryPointerAt(450));

    expect(onPositionChange).toHaveBeenCalledWith(0.5);
  });

  it("全体を映しているとき、トラックの両端から 8px 以内を押すと、0 と 1 を選ぶ", () => {
    const { onPositionChange } = renderAt(MODERN19_CENTER);
    const track = laidOutTrack();

    fireEvent.pointerDown(track, primaryPointerAt(TRACK_LEFT + 6));
    fireEvent.pointerDown(
      track,
      primaryPointerAt(TRACK_LEFT + TRACK_WIDTH - 6),
    );

    expect(onPositionChange.mock.calls).toEqual([[0], [1]]);
  });

  it("拡大しているとき、両端の近くも押した位置のままで、表示範囲の中の位置を選ぶ", () => {
    const { onPositionChange } = renderAt(MODERN19_CENTER);
    zoomIn();

    fireEvent.pointerDown(laidOutTrack(), primaryPointerAt(TRACK_LEFT + 175));

    // 表示範囲は 3.5/7 から幅 2/7 で、トラックの 1/4 は 3.5/7 + 0.25 * 2/7 に当たり、目盛りへ丸めると 400/700 になる。
    expect(onPositionChange).toHaveBeenCalledWith(400 / 700);
  });

  it("トラックを押したまま動かすと、動かした先の位置を渡し、ドラッグ中であることを示す", () => {
    const { onPositionChange } = renderAt(0);
    const track = laidOutTrack();

    fireEvent.pointerDown(track, primaryPointerAt(300));
    fireEvent.pointerMove(track, primaryPointerAt(450));

    expect(onPositionChange).toHaveBeenLastCalledWith(0.5);
    expect(screen.getByTestId("era-slider")).toHaveAttribute(
      "data-dragging",
      "true",
    );
  });

  it("押した位置からのずれが小さいうちは、ドラッグ中とみなさない", () => {
    renderAt(0);
    const track = laidOutTrack();

    fireEvent.pointerDown(track, primaryPointerAt(300));
    fireEvent.pointerMove(track, primaryPointerAt(303));

    expect(screen.getByTestId("era-slider")).not.toHaveAttribute(
      "data-dragging",
    );
  });

  it("ポインタを離すと、離した位置を渡し、ドラッグ中でなくなる", () => {
    const { onPositionChange } = renderAt(0);
    const track = laidOutTrack();

    fireEvent.pointerDown(track, primaryPointerAt(300));
    fireEvent.pointerMove(track, primaryPointerAt(450));
    fireEvent.pointerUp(track, primaryPointerAt(450));

    expect(onPositionChange).toHaveBeenLastCalledWith(0.5);
    expect(screen.getByTestId("era-slider")).not.toHaveAttribute(
      "data-dragging",
    );
  });

  it("指でトラックを押しただけでは位置を渡さず、動かさずに離すと、離した位置を渡す", () => {
    const { onPositionChange } = renderAt(0);
    const track = laidOutTrack();

    fireEvent.pointerDown(track, touchAt(450, 40));

    expect(onPositionChange).not.toHaveBeenCalled();

    fireEvent.pointerUp(track, touchAt(450, 40));

    expect(onPositionChange).toHaveBeenLastCalledWith(0.5);
  });

  it("指でトラックを押して最初に横へ動かすと、動かした先の位置を渡す", () => {
    const { onPositionChange } = renderAt(0);
    const track = laidOutTrack();

    fireEvent.pointerDown(track, touchAt(300, 40));
    fireEvent.pointerMove(track, touchAt(450, 42));

    expect(onPositionChange).toHaveBeenLastCalledWith(0.5);
  });

  it("指でトラックを押して最初に縦へ動かすと、その後に横へ動かしても離しても位置を渡さない", () => {
    const { onPositionChange } = renderAt(0);
    const track = laidOutTrack();

    fireEvent.pointerDown(track, touchAt(300, 40));
    fireEvent.pointerMove(track, touchAt(302, 0));
    fireEvent.pointerMove(track, touchAt(450, 0));
    fireEvent.pointerUp(track, touchAt(450, 0));

    expect(onPositionChange).not.toHaveBeenCalled();
  });

  it("ポインタを離した後に動かしても、onPositionChange を呼ばない", () => {
    const { onPositionChange } = renderAt(0);
    const track = laidOutTrack();

    fireEvent.pointerDown(track, primaryPointerAt(300));
    fireEvent.pointerUp(track, primaryPointerAt(300));
    onPositionChange.mockClear();
    fireEvent.pointerMove(track, primaryPointerAt(450));

    expect(onPositionChange).not.toHaveBeenCalled();
  });

  it("ブラウザがポインタの追跡を打ち切ったら、位置を変えずに追うのをやめる", () => {
    const { onPositionChange } = renderAt(0);
    const track = laidOutTrack();

    fireEvent.pointerDown(track, primaryPointerAt(300));
    fireEvent.pointerCancel(track, primaryPointerAt(300));
    onPositionChange.mockClear();
    fireEvent.pointerMove(track, primaryPointerAt(450));

    expect(onPositionChange).not.toHaveBeenCalled();
  });

  it("マウスの副ボタンでトラックを押しても、onPositionChange を呼ばない", () => {
    const { onPositionChange } = renderAt(0);

    fireEvent.pointerDown(laidOutTrack(), {
      ...primaryPointerAt(450),
      button: 2,
    });

    expect(onPositionChange).not.toHaveBeenCalled();
  });

  it("トラックを押すと、続けて矢印キーで動かせるようスライダーにフォーカスが移る", () => {
    renderAt(0);

    fireEvent.pointerDown(laidOutTrack(), primaryPointerAt(450));

    expect(screen.getByRole("slider", { name: "時代" })).toHaveFocus();
  });

  it("つまみを押しても、トラックと同じく押した横の位置を onPositionChange へ渡す", () => {
    const { onPositionChange } = renderAt(0);
    laidOutTrack();

    fireEvent.pointerDown(
      screen.getByTestId("era-slider-thumb"),
      primaryPointerAt(450),
    );

    expect(onPositionChange).toHaveBeenCalledWith(0.5);
  });

  it("閉じる操作を渡すと閉じるボタンを出し、押すと渡した操作を呼ぶ", () => {
    const onClose = vi.fn();
    render(
      <EraSlider
        lockedWindow={null}
        eras={ERAS}
        presentEnd={PRESENT_END}
        position={0}
        onPositionChange={() => {}}
        zoomedEraCount={2}
        onClose={onClose}
        selectionHeading={null}
        selectionAction={null}
      />,
    );

    fireEvent.click(
      screen.getByRole("button", { name: "時代スライダーを閉じる" }),
    );

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("閉じるボタンを見せない設定なら、ボタンを操作できなくする", () => {
    render(
      <EraSlider
        lockedWindow={null}
        eras={ERAS}
        presentEnd={PRESENT_END}
        position={0}
        onPositionChange={() => {}}
        zoomedEraCount={2}
        onClose={() => {}}
        isCloseShown={false}
        selectionHeading={null}
        selectionAction={null}
      />,
    );

    expect(screen.getByTestId("era-slider-close")).toHaveAttribute("inert");
  });

  it("閉じる操作を渡さなければ、閉じるボタンを出さない", () => {
    renderAt(0);

    expect(
      screen.queryByRole("button", { name: "時代スライダーを閉じる" }),
    ).toBeNull();
  });

  it("選択中の見出しを渡すと、帯の見本と「表示中」と年の範囲の代わりに描く", () => {
    render(
      <EraSlider
        lockedWindow={{ start: -900, end: -200 }}
        eras={ERAS}
        presentEnd={PRESENT_END}
        position={0}
        onPositionChange={() => {}}
        zoomedEraCount={2}
        onClose={null}
        selectionHeading={<p data-testid="selection-heading">スパルタ</p>}
        selectionAction={null}
      />,
    );

    expect(screen.getByTestId("selection-heading")).toHaveTextContent(
      "スパルタ",
    );
    expect(screen.queryByText("表示中")).toBeNull();
  });

  it("選択中の見出しを渡さなければ、年の範囲の前に「表示中」を出す", () => {
    renderAt(0);

    expect(screen.getByText("表示中")).toBeInTheDocument();
  });

  it("選択についての操作を渡すと、拡大のボタンの前に描く", () => {
    render(
      <EraSlider
        lockedWindow={{ start: -900, end: -200 }}
        eras={ERAS}
        presentEnd={PRESENT_END}
        position={0}
        onPositionChange={() => {}}
        zoomedEraCount={2}
        onClose={null}
        selectionHeading={null}
        selectionAction={<button type="button">選択を解除</button>}
      />,
    );

    const buttons = screen
      .getAllByRole("button")
      .map((button) => button.getAttribute("aria-label") ?? button.textContent);

    expect(buttons.indexOf("選択を解除")).toBeLessThan(
      buttons.indexOf("表示範囲を拡大して細かく調整する"),
    );
  });

  it("拡大中にキーボードで位置を少し動かしても、窓が範囲に収まっているあいだは範囲を動かさない", () => {
    render(<SliderWithPosition />);
    zoomIn();
    const before = firstCellLeftPercent();
    const slider = screen.getByRole<HTMLInputElement>("slider", {
      name: "時代",
    });

    fireEvent.change(slider, {
      target: { value: String(Number(slider.value) + 1) },
    });

    expect(firstCellLeftPercent()).toBe(before);
  });

  it("拡大中にキーボードで位置が範囲の外へ動いたら、窓が入る最小の移動で範囲が追う", () => {
    render(<SliderWithPosition />);
    zoomIn();
    const before = firstCellLeftPercent();
    const slider = screen.getByRole<HTMLInputElement>("slider", {
      name: "時代",
    });

    fireEvent.change(slider, { target: { value: slider.max } });

    expect(firstCellLeftPercent()).toBeLessThan(before);
  });

  it("窓を固定し、帯がトラックに対して広ければ、始まりと終わりの年を帯の両端に分けて描く", () => {
    render(
      <EraSlider
        lockedWindow={{ start: 1000, end: 1900 }}
        eras={ERAS}
        presentEnd={PRESENT_END}
        position={0}
        onPositionChange={() => {}}
        zoomedEraCount={2}
        onClose={null}
        selectionHeading={null}
        selectionAction={null}
      />,
    );

    expect(
      screen
        .getAllByTestId("era-boundary-year")
        .map((label) => label.textContent),
    ).toEqual(["1000", "1900"]);
  });

  it("ビルドした年に始まり現在まで続く期間に窓を固定すると、始まりの年と「現在」を 1 つの文字にまとめて描く", () => {
    render(
      <EraSlider
        lockedWindow={{ start: PRESENT_END, end: PRESENT_END, isOngoing: true }}
        eras={ERAS}
        presentEnd={PRESENT_END}
        position={0}
        onPositionChange={() => {}}
        zoomedEraCount={2}
        onClose={null}
        selectionHeading={null}
        selectionAction={null}
      />,
    );

    expect(screen.getByTestId("era-boundary-year")).toHaveTextContent(
      `${PRESENT_END}–現在`,
    );
  });

  it("現在まで続く期間に窓を固定すると、帯の終わりの年と読み上げの終わりを「現在」にする", () => {
    render(
      <EraSlider
        lockedWindow={{ start: 1000, end: PRESENT_END, isOngoing: true }}
        eras={ERAS}
        presentEnd={PRESENT_END}
        position={0}
        onPositionChange={() => {}}
        zoomedEraCount={2}
        onClose={null}
        selectionHeading={null}
        selectionAction={null}
      />,
    );

    expect(
      screen
        .getAllByTestId("era-boundary-year")
        .map((label) => label.textContent),
    ).toEqual(["1000", "現在"]);
    expect(screen.getByRole("slider")).toHaveAttribute(
      "aria-valuetext",
      "1000年〜現在",
    );
  });

  it("窓を固定し、帯が狭くて両端の年が重なるなら、1 つの文字にまとめて描く", () => {
    render(
      <EraSlider
        lockedWindow={{ start: 1800, end: 1810 }}
        eras={ERAS}
        presentEnd={PRESENT_END}
        position={0}
        onPositionChange={() => {}}
        zoomedEraCount={2}
        onClose={null}
        selectionHeading={null}
        selectionAction={null}
      />,
    );

    expect(
      screen
        .getAllByTestId("era-boundary-year")
        .map((label) => label.textContent),
    ).toEqual(["1800–1810"]);
  });

  it("窓を固定すると、位置によらず固定した年の範囲を表示し、操作を受けない", () => {
    const onPositionChange = vi.fn();

    render(
      <EraSlider
        lockedWindow={{ start: -900, end: -200 }}
        eras={ERAS}
        presentEnd={PRESENT_END}
        position={MODERN19_CENTER}
        onPositionChange={onPositionChange}
        zoomedEraCount={2}
        onClose={null}
        selectionHeading={null}
        selectionAction={null}
      />,
    );

    const slider = screen.getByRole("slider");

    expect(slider).toHaveAttribute("aria-valuetext", "前900年〜前200年");
    expect(
      screen
        .getAllByTestId("era-boundary-year")
        .map((label) => label.textContent),
    ).toEqual(["前900–前200"]);
    expect(slider).toBeDisabled();
    expect(screen.getByTestId("era-slider-thumb")).not.toHaveAttribute(
      "data-visible",
    );

    fireEvent.pointerDown(laidOutTrack(), {
      button: 0,
      clientX: TRACK_LEFT + 10,
      pointerId: 1,
    });

    expect(onPositionChange).not.toHaveBeenCalled();
  });

  it("スライダーを動かすと、値を 0..1 の位置に直して onPositionChange へ渡す", () => {
    const { onPositionChange } = renderAt(0);
    const slider = screen.getByRole<HTMLInputElement>("slider", {
      name: "時代",
    });

    fireEvent.change(slider, { target: { value: slider.max } });

    expect(onPositionChange).toHaveBeenCalledWith(1);
  });

  describe("拡大中に指をトラックの端で押さえたままにしたとき", () => {
    afterEach(() => {
      vi.useRealTimers();
    });

    /** 拡大し、トラックの左端から `ratio` の位置を `holdMs` だけ押さえたとき、先頭の era のセルが左へ動いた量（%）を返す。 */
    function shiftAfterHolding(ratio: number, holdMs = 1000): number {
      vi.useFakeTimers();
      render(<SliderWithPosition />);
      zoomIn();
      const track = laidOutTrack();
      const before = firstCellLeftPercent();
      const clientX = TRACK_LEFT + TRACK_WIDTH * ratio;

      fireEvent.pointerDown(track, primaryPointerAt(clientX));
      // 押した指が 1px 揺れても、送り始めの時刻は変わらない。
      fireEvent.pointerMove(track, primaryPointerAt(clientX + 1));
      act(() => {
        vi.advanceTimersByTime(holdMs);
      });

      return before - firstCellLeftPercent();
    }

    it("端に近くても遠くても、表示範囲を同じ速さで送る", () => {
      const atEdge = shiftAfterHolding(1);
      cleanup();
      const nearEdge = shiftAfterHolding(0.96);

      // 押して 0.25 秒は送らず、残りの 0.75 秒で 0.8 区間 / 秒ずれると、2 区間を映す範囲の 30% にあたる。
      expect(atEdge).toBeCloseTo(30, 0);
      expect(nearEdge).toBeCloseTo(atEdge, 0);
    });

    it("端で押してすぐ離すタップでは、表示範囲を送らない", () => {
      expect(shiftAfterHolding(1, 200)).toBeCloseTo(0, 5);
    });

    it("端で押したまま動かさなくても、少し待つと表示範囲を送り始める", () => {
      expect(shiftAfterHolding(1, 600)).toBeGreaterThan(0);
    });
  });
});
