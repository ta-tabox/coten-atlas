import { describe, expect, it } from "vitest";
import {
  CANDIDATE_CARD_MARGIN_PX,
  CANDIDATE_CARD_WIDTH_PX,
  CANDIDATE_LIST_MAX_HEIGHT_PX,
  getCandidateCardLeft,
  getCandidateCardPlacement,
} from "@/lib/map/candidate-card";

describe("getCandidateCardLeft", () => {
  it("画面に収まるとき、枠を代表点の水平の中央に置く", () => {
    expect(getCandidateCardLeft(200, 390)).toBe(
      200 - CANDIDATE_CARD_WIDTH_PX / 2,
    );
  });

  it("左の端からはみ出すとき、左の余白の位置へずらす", () => {
    expect(getCandidateCardLeft(10, 390)).toBe(CANDIDATE_CARD_MARGIN_PX);
  });

  it("右の端からはみ出すとき、右の余白の内側へずらす", () => {
    expect(getCandidateCardLeft(380, 390)).toBe(
      390 - CANDIDATE_CARD_WIDTH_PX - CANDIDATE_CARD_MARGIN_PX,
    );
  });
});

describe("getCandidateCardPlacement", () => {
  const base = {
    cardHeight: 150,
    gap: 22,
    topClearance: 56,
    bottomClearance: 0,
    viewportHeight: 800,
  };

  it("代表点の上に吹き出しの高さが入るとき、上に置き、一覧の上限を既定のままにする", () => {
    expect(getCandidateCardPlacement({ ...base, pointY: 400 })).toEqual({
      side: "above",
      top: 378,
      maxHeightPx: CANDIDATE_LIST_MAX_HEIGHT_PX,
    });
  });

  it("上の空きが吹き出しの高さより狭いとき、代表点の下に置く", () => {
    // 上に使える高さは 100 - 22 - 56 = 22px で、吹き出しの 150px が入らない。
    expect(getCandidateCardPlacement({ ...base, pointY: 100 })).toEqual({
      side: "below",
      top: 122,
      maxHeightPx: CANDIDATE_LIST_MAX_HEIGHT_PX,
    });
  });

  it("上の高さがちょうど吹き出しの高さなら、上に置く", () => {
    expect(
      getCandidateCardPlacement({ ...base, pointY: 56 + 22 + 150 }).side,
    ).toBe("above");
  });

  it("上にも下にも収まらないとき、広い方に置き、一覧の上限をその広さまで縮める", () => {
    // 画面の高さ 300、シート 100: 下に使える高さは 300 - 100 - (120 + 22) = 58px、上は 120 - 22 - 56 = 42px。
    expect(
      getCandidateCardPlacement({
        ...base,
        pointY: 120,
        cardHeight: 192,
        bottomClearance: 100,
        viewportHeight: 300,
      }),
    ).toEqual({ side: "below", top: 142, maxHeightPx: 58 });
  });

  it("上の方が広いのにどちらにも収まらないとき、上に置き、上の広さまで縮める", () => {
    expect(
      getCandidateCardPlacement({
        ...base,
        pointY: 200,
        cardHeight: 192,
        bottomClearance: 100,
        viewportHeight: 300,
      }),
    ).toEqual({ side: "above", top: 178, maxHeightPx: 122 });
  });

  it("使える高さが無いとき、一覧の上限を 0 にする", () => {
    expect(
      getCandidateCardPlacement({
        ...base,
        pointY: 60,
        bottomClearance: 800,
      }).maxHeightPx,
    ).toBe(0);
  });

  it("下に置いたとき、シートの上端を使える高さの下端にする", () => {
    // 代表点の下に使える高さ: 600 - 300 - (90 + 22) = 188px で、吹き出しの 150px が入る。
    expect(
      getCandidateCardPlacement({
        ...base,
        pointY: 90,
        bottomClearance: 300,
        viewportHeight: 600,
      }),
    ).toMatchObject({ side: "below", maxHeightPx: 188 });
  });
});
