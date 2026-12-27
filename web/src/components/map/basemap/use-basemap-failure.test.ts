import { act, renderHook } from "@testing-library/react";
import type { ErrorEvent as MapErrorEvent } from "react-map-gl/maplibre";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useBasemapFailure } from "@/components/map/basemap/use-basemap-failure";

/**
 * MapLibre の error のイベントを作る。
 * `style` は地図の `getStyle` が返す値で、スタイルを読み終える前の地図なら undefined を渡す。
 */
function mapErrorEvent(style: unknown): MapErrorEvent {
  return {
    error: new Error("ベースマップの取得に失敗した"),
    target: { getStyle: () => style },
  } as unknown as MapErrorEvent;
}

describe("useBasemapFailure", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("スタイルを読み終える前に地図が error を出すと、ベースマップを表示できなかったとする", () => {
    const { result } = renderHook(() => useBasemapFailure());

    expect(result.current.isBasemapFailed).toBe(false);

    act(() => result.current.reportMapError(mapErrorEvent(undefined)));

    expect(result.current.isBasemapFailed).toBe(true);
  });

  it("スタイルを読み終えた後のタイルの error では、ベースマップを表示できなかったとしない", () => {
    const { result } = renderHook(() => useBasemapFailure());

    act(() => result.current.reportMapError(mapErrorEvent({ version: 8 })));

    expect(result.current.isBasemapFailed).toBe(false);
  });

  it("地図が出した error を console.error に出力する", () => {
    const { result } = renderHook(() => useBasemapFailure());
    const event = mapErrorEvent({ version: 8 });

    act(() => result.current.reportMapError(event));

    expect(console.error).toHaveBeenCalledWith(event.error);
  });
});
