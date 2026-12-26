/**
 * 検証するのは、選択と era の位置を URL から読む時機と、URL へ書く時機と、履歴に積むかである。
 * クエリ文字列と状態の相互の写し方は `url-state.test.ts` が検証する。
 */

import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ERA_URL_DEBOUNCE_MS,
  useUrlState,
} from "@/components/screen/use-url-state";
import type { EraList } from "@/lib/schema/era";
import type { SeriesList } from "@/lib/schema/series";

const SERIES: SeriesList = [
  {
    id: "sparta",
    title: "スパルタ",
    anchor: "sparta-city",
    timeRange: { start: -900, end: -200 },
    region: "ヨーロッパ",
    season: 2,
    links: {},
    tags: [],
  },
];

/** 1 区間が era 空間の 0.5 を占めるので、1825 年は 0.625 の位置に当たる。 */
const ERAS: EraList = [
  { id: "medieval", label: "中世", start: 550, end: 1800 },
  { id: "modern19", label: "19世紀", start: 1800, end: 1900 },
];

const FALLBACK_ERA_POSITION = 0.75;

/** URL のクエリ文字列を `search` にしてからフックを描画し、`onHistorySelect` のモックと一緒に返す。 */
function renderUrlState(search = "") {
  window.history.replaceState(null, "", `/${search}`);

  const onHistorySelect = vi.fn();
  const { result } = renderHook(() =>
    useUrlState({
      seriesList: SERIES,
      eras: ERAS,
      presentEnd: 2026,
      fallbackEraPosition: FALLBACK_ERA_POSITION,
      onHistorySelect,
    }),
  );

  return { result, onHistorySelect };
}

/** ブラウザの戻る・進むで、URL のクエリ文字列が `search` に変わったことにする。 */
function moveHistoryTo(search: string): void {
  act(() => {
    window.history.replaceState(null, "", `/${search}`);
    window.dispatchEvent(new PopStateEvent("popstate"));
  });
}

describe("useUrlState", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    window.history.replaceState(null, "", "/");
  });

  it("URL にシリーズの id を持って開くと、そのシリーズを選択中にし、`onHistorySelect` は呼ばない", () => {
    const { result, onHistorySelect } = renderUrlState("?series=sparta");

    expect(result.current.selectedSeriesId).toBe("sparta");
    expect(onHistorySelect).not.toHaveBeenCalled();
  });

  it("URL がシリーズの id と年を持てば、年を読まずに era の位置を既定の値にする", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const { result } = renderUrlState("?series=sparta&year=1825");

    expect(result.current.eraPosition).toBe(FALLBACK_ERA_POSITION);
  });

  it("URL が未知のシリーズの id を持てば、選択なしで開き、読み捨てた id を console.warn に出す", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { result } = renderUrlState("?series=unknown");

    expect(result.current.selectedSeriesId).toBeNull();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('"unknown"'));
  });

  it("URL が読める値だけを持てば、console.warn に出さない", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    renderUrlState("?year=1825");

    expect(warn).not.toHaveBeenCalled();
  });

  it("URL の年で開くと、era の位置をその年の位置にする", () => {
    const { result } = renderUrlState("?year=1825");

    expect(result.current.eraPosition).toBe(0.625);
  });

  it("シリーズを選ぶと、URL にシリーズの id を書いて履歴に積む", () => {
    const { result } = renderUrlState();
    const lengthBefore = window.history.length;

    act(() => result.current.setSelectedSeriesId("sparta"));

    expect(window.location.search).toBe("?series=sparta");
    expect(window.history.length).toBe(lengthBefore + 1);
  });

  it("era の位置を変えると、待ちが明けた後に URL の年を書き換え、履歴に積まない", () => {
    const { result } = renderUrlState();
    const lengthBefore = window.history.length;

    act(() => result.current.setEraPosition(0.625));
    act(() => vi.advanceTimersByTime(ERA_URL_DEBOUNCE_MS));

    expect(window.location.search).toBe("?year=1825");
    expect(window.history.length).toBe(lengthBefore);
  });

  it("era の位置を短い時間に 200 回変えても、待ちが明けるまで replaceState を呼ばず、明けた後に 1 回だけ呼ぶ", () => {
    const { result } = renderUrlState();
    const replaceState = vi.spyOn(window.history, "replaceState");

    for (let step = 1; step <= 200; step += 1) {
      act(() => result.current.setEraPosition(step / 200));
      act(() => vi.advanceTimersByTime(ERA_URL_DEBOUNCE_MS - 1));
    }

    expect(replaceState).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(1));

    expect(replaceState).toHaveBeenCalledOnce();
    expect(window.location.search).toBe("?year=1900");
  });

  it("era の位置を変えた直後にシリーズを選ぶと、選択を待たずに履歴へ積み、待っていた年の書き込みは選択後の URL を書き換えない", () => {
    const { result } = renderUrlState();
    const lengthBefore = window.history.length;

    act(() => result.current.setEraPosition(0.625));
    act(() => result.current.setSelectedSeriesId("sparta"));

    expect(window.location.search).toBe("?series=sparta");
    expect(window.history.length).toBe(lengthBefore + 1);

    act(() => vi.advanceTimersByTime(ERA_URL_DEBOUNCE_MS));

    expect(window.location.search).toBe("?series=sparta");
  });

  it("ブラウザの戻るで URL が変わると、選択を URL から読み直し、履歴に積み増さない", () => {
    const { result, onHistorySelect } = renderUrlState();

    act(() => result.current.setSelectedSeriesId("sparta"));
    const lengthBefore = window.history.length;

    moveHistoryTo("?year=1850");

    expect(result.current.selectedSeriesId).toBeNull();
    expect(window.location.search).toBe("?year=1850");
    expect(window.history.length).toBe(lengthBefore);
    expect(onHistorySelect).not.toHaveBeenCalled();
  });

  it("ブラウザの戻るで URL がシリーズを指すと、そのシリーズを選択中にし、era の位置を変えずに `onHistorySelect` を呼ぶ", () => {
    const { result, onHistorySelect } = renderUrlState("?year=1825");

    moveHistoryTo("?series=sparta");

    expect(result.current.selectedSeriesId).toBe("sparta");
    expect(result.current.eraPosition).toBe(0.625);
    expect(onHistorySelect).toHaveBeenCalledExactlyOnceWith("sparta");
  });
});
