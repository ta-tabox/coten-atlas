/**
 * スタイルの取得は、グローバルの `fetch` を差し替えて応答を決める。
 * 地名と色の書き換えの中身は `basemap-labels.test.ts` と `basemap-colors.test.ts` が検証する。
 */

import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useBasemapStyle } from "@/components/map/basemap/use-basemap-style";
import { toBasemapColorStyle } from "@/lib/map/basemap-colors";
import { toJapaneseLabelStyle } from "@/lib/map/basemap-labels";
import { BASEMAP_STYLE_URL } from "@/lib/map/config";

/** 取得したスタイルとして返す、国名のレイヤ 1 つだけを持つスタイル。 */
const BASEMAP_STYLE = {
  version: 8,
  sources: {},
  layers: [
    {
      id: "label_country_1",
      type: "symbol",
      source: "openmaptiles",
      layout: {
        "text-field": ["coalesce", ["get", "name_en"], ["get", "name"]],
      },
    },
  ],
};

/** `fetch` が `response` を返す中でフックを描画し、取得が終わった後の値を返す。 */
async function renderStyleHook(response: Partial<Response>) {
  vi.stubGlobal(
    "fetch",
    vi.fn(() => Promise.resolve(response as Response)),
  );

  const { result } = renderHook(() => useBasemapStyle());

  // 取得の Promise が解決するまで待つ。
  await act(async () => {});

  return result.current;
}

describe("useBasemapStyle", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("OpenFreeMap から取得したスタイルを、地名を日本語に、色を公開画面の配色にして返す", async () => {
    const style = await renderStyleHook({
      ok: true,
      json: () => Promise.resolve(BASEMAP_STYLE),
    });

    expect(fetch).toHaveBeenCalledWith(BASEMAP_STYLE_URL);
    expect(style).toEqual(
      toBasemapColorStyle(toJapaneseLabelStyle(BASEMAP_STYLE)),
    );
  });

  it("取得に失敗すると、書き換えないスタイルの URL を返す", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});

    const style = await renderStyleHook({
      ok: false,
      status: 503,
      statusText: "Service Unavailable",
    });

    expect(style).toBe(BASEMAP_STYLE_URL);
  });

  it("取得が終わるまでは null を返す", () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => {})),
    );

    const { result } = renderHook(() => useBasemapStyle());

    expect(result.current).toBeNull();
  });
});
