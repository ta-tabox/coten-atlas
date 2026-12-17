import type { MapRef } from "react-map-gl/maplibre";
import { describe, expect, it, vi } from "vitest";
import { withProjectedAnchor } from "@/components/map/pointer/project-anchor";

describe("withProjectedAnchor", () => {
  it("経度と緯度を画面上の位置にし、ほかの値を保ったまま anchor だけを差し替える", () => {
    const project = vi.fn(() => ({ x: 60, y: 80 }));
    const overlayPoint = {
      seriesIds: ["a", "b"],
      coordinates: [10, 20] as [number, number],
      anchor: { x: 1, y: 2 },
    };

    const map = { project } as unknown as MapRef;
    const result = withProjectedAnchor(overlayPoint, map);

    expect(project).toHaveBeenCalledWith([10, 20]);
    expect(result).toEqual({ ...overlayPoint, anchor: { x: 60, y: 80 } });
    expect(overlayPoint.anchor).toEqual({ x: 1, y: 2 });
  });
});
