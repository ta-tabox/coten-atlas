import { describe, expect, it } from "vitest";
import {
  formatApproximateTimeRange,
  formatCoordinates,
  formatRangeEndWithoutUnit,
  formatShortTimeRange,
  formatTagCondition,
  formatTimeRange,
  formatTimeRangeWithoutUnit,
  formatYearWithoutUnit,
  getEpisodeTitleParts,
} from "@/lib/format";

describe("formatYearWithoutUnit", () => {
  it("紀元前には「前」を付け、紀元は数字だけにして、単位を付けない", () => {
    expect(formatYearWithoutUnit(-800)).toBe("前800");
    expect(formatYearWithoutUnit(550)).toBe("550");
  });
});

describe("formatTimeRangeWithoutUnit", () => {
  it("両端から単位「年」を外し、紀元前の端にだけ「前」を付ける", () => {
    expect(formatTimeRangeWithoutUnit({ start: -800, end: 550 })).toBe(
      "前800〜550",
    );
  });

  it("現在まで続く年代は、始まりがビルドした年でも終わりを「現在」にする", () => {
    expect(
      formatTimeRangeWithoutUnit({ start: 2026, end: 2026, isOngoing: true }),
    ).toBe("2026〜現在");
  });

  it("同じ年の両端は、その年 1 つだけにする", () => {
    expect(formatTimeRangeWithoutUnit({ start: -660, end: -660 })).toBe(
      "前660",
    );
  });
});

describe("formatRangeEndWithoutUnit", () => {
  it("現在まで続く年代の終わりは、年でなく「現在」にする", () => {
    expect(
      formatRangeEndWithoutUnit({ start: 1967, end: 2026, isOngoing: true }),
    ).toBe("現在");
  });

  it("終わった年代の終わりは、単位を付けない年にする", () => {
    expect(formatRangeEndWithoutUnit({ start: 1162, end: 1227 })).toBe("1227");
  });
});

describe("formatTimeRange", () => {
  it("現在まで続く年代は、終わりを「現在」にする", () => {
    expect(formatTimeRange({ start: 1967, end: 2026, isOngoing: true })).toBe(
      "1967年〜現在",
    );
  });

  it("紀元前から紀元へ跨る年代は、紀元前の端にだけ「前」を付ける", () => {
    expect(formatTimeRange({ start: -800, end: 550 })).toBe("前800年〜550年");
  });

  it("紀元前に閉じた年代は、両端に「前」を付ける", () => {
    expect(formatTimeRange({ start: -900, end: -200 })).toBe(
      "前900年〜前200年",
    );
  });

  it("1 年の出来事はその年だけを書く", () => {
    expect(formatTimeRange({ start: -660, end: -660 })).toBe("前660年");
  });
});

describe("formatApproximateTimeRange", () => {
  it("始まりだけを指せば、始まりの年にだけ「頃」を付ける", () => {
    expect(
      formatApproximateTimeRange({ start: 1162, end: 1227 }, ["start"]),
    ).toBe("1162年頃〜1227年");
  });

  it("終わりだけを指せば、終わりの年にだけ「頃」を付ける", () => {
    expect(
      formatApproximateTimeRange({ start: -247, end: -183 }, ["end"]),
    ).toBe("前247年〜前183年頃");
  });

  it("現在まで続く年代は、始まりの年にだけ「頃」を付ける", () => {
    expect(
      formatApproximateTimeRange({ start: 1967, end: 2026, isOngoing: true }, [
        "start",
      ]),
    ).toBe("1967年頃〜現在");
  });

  it("端を指さなければ「頃」を付けない", () => {
    expect(formatApproximateTimeRange({ start: 1162, end: 1227 }, [])).toBe(
      "1162年〜1227年",
    );
  });

  it("1 年の出来事は、どちらの端を指しても、その年 1 つに「頃」を付ける", () => {
    expect(
      formatApproximateTimeRange({ start: -660, end: -660 }, ["end"]),
    ).toBe("前660年頃");
  });
});

describe("formatTagCondition", () => {
  it("タグが 1 つなら、そのタグを持つ句にする", () => {
    expect(formatTagCondition(["戦争"])).toBe("「戦争」を持つ");
  });

  it("タグが 2 つ以上なら、すべてを持つ句にする", () => {
    expect(formatTagCondition(["戦争", "人物"])).toBe(
      "「戦争」「人物」をすべて持つ",
    );
  });
});

describe("formatCoordinates", () => {
  it("経度と緯度を名前を添えて、持っている桁のまま並べる", () => {
    expect(formatCoordinates([131.399, 34.4])).toBe("経度 131.399・緯度 34.4");
  });
});

describe("getEpisodeTitleParts", () => {
  it("先頭の【NN-M】と末尾の【COTEN RADIO …】を両方外し、回の番号 M を返す", () => {
    expect(
      getEpisodeTitleParts(
        "【68-4】陰謀論は誰が広めた？【COTEN RADIOショート フランス革命と陰謀論編4】",
      ),
    ).toEqual({
      episodeNumber: 4,
      titleWithoutBrackets: "陰謀論は誰が広めた？",
    });
  });

  it("先頭の括弧だけある題号は、先頭だけを外す", () => {
    expect(getEpisodeTitleParts("【34-12】鎌倉幕府の終わり")).toEqual({
      episodeNumber: 12,
      titleWithoutBrackets: "鎌倉幕府の終わり",
    });
  });

  it("末尾の括弧だけある題号は、末尾だけを外し、回の番号を null にする", () => {
    expect(
      getEpisodeTitleParts("鎌倉幕府の終わり【COTEN RADIO 鎌倉武士編12】"),
    ).toEqual({
      episodeNumber: null,
      titleWithoutBrackets: "鎌倉幕府の終わり",
    });
  });

  it("括弧の無い題号は、そのまま返し、回の番号を null にする", () => {
    expect(
      getEpisodeTitleParts("＜特別編＞あの日をたどろう！元寇防塁へ"),
    ).toEqual({
      episodeNumber: null,
      titleWithoutBrackets: "＜特別編＞あの日をたどろう！元寇防塁へ",
    });
  });

  it("題号の途中の括弧は外さない", () => {
    expect(
      getEpisodeTitleParts(
        "【2-1】【特別回】スパルタ【COTEN RADIO スパルタ編1】",
      ),
    ).toEqual({ episodeNumber: 1, titleWithoutBrackets: "【特別回】スパルタ" });
  });
});

describe("formatShortTimeRange", () => {
  it("単位の「年」を末尾に一つだけ付ける", () => {
    expect(formatShortTimeRange({ start: -800, end: -192 })).toBe(
      "前800〜前192年",
    );
  });

  it("現在まで続く範囲には、単位を付けない", () => {
    expect(
      formatShortTimeRange({ start: 882, end: 2027, isOngoing: true }),
    ).toBe("882〜現在");
  });
});
