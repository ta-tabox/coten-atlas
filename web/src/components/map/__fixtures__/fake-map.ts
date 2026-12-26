/**
 * jsdom で描画できない MapLibreMap の代わりに `react-map-gl/maplibre` のモックが返す部品と、その部品が受け取った props を読む関数を置く。
 * 代わりの部品は children を描画しないので、地図の上に重ねる部品は、受け取った `children` の要素の props で読む。
 */

import {
  Children,
  isValidElement,
  type JSXElementConstructor,
  type ReactElement,
  type ReactNode,
  type Ref,
} from "react";
import type { MapProps, MapRef } from "react-map-gl/maplibre";
import { vi } from "vitest";

/** MapLibreMap のモックが受け取る props。 */
type MockMapProps = MapProps & { ref?: Ref<MapRef> };

/** MapLibreMap のモックが `ref` に入れる地図の `easeTo`。 */
export const easeTo = vi.fn();

/**
 * 偽の地図の `project` に渡す関数で、経度と緯度をそのまま画面の位置（px）として返す。
 * テストが経度・緯度の値で画面上の距離を決められるようにする。
 */
export function projectAsIs(
  position: [number, number] | { lng: number; lat: number },
): { x: number; y: number } {
  return Array.isArray(position)
    ? { x: position[0], y: position[1] }
    : { x: position.lng, y: position.lat };
}

/**
 * `react-map-gl/maplibre` の既定の export と差し替えるモック関数。
 * 受け取った props を記録し、`MapCanvas` と、`MapCanvas` が `mapRef` を渡すフックが呼ぶ操作だけを持つ、レイヤも source も無い偽の地図を `ref` に入れる。
 */
export const mapMock = vi.fn<(props: MockMapProps) => null>((props) => {
  if (typeof props.ref === "object" && props.ref !== null) {
    props.ref.current = {
      easeTo,
      // 中心が (0, 0) で `project` が座標をそのまま返すので、動かす差分は移動先の経度と緯度に一致する。
      panBy: (offset: [number, number], options: object) =>
        easeTo({ center: offset, ...options }),
      project: projectAsIs,
      getCenter: () => ({ lng: 0, lat: 0 }),
      getMap: () => ({
        getLayer: () => undefined,
        getSource: () => undefined,
      }),
    } as unknown as MapRef;
  }

  return null;
});

/** 直近のレンダリングで MapLibreMap が受け取った props を返す。 */
export function lastProps(): MockMapProps {
  const [props] = mapMock.mock.calls[mapMock.mock.calls.length - 1];

  return props;
}

/**
 * `children` とその子孫の要素から、`matches` が true を返す要素を先に見つかった 1 つだけ返す。
 * 無ければ null を返す。
 */
function findElement(
  children: ReactNode,
  matches: (element: ReactElement<Record<string, unknown>>) => boolean,
): ReactElement | null {
  for (const child of Children.toArray(children)) {
    if (!isValidElement<{ children?: ReactNode }>(child)) {
      continue;
    }

    if (matches(child)) {
      return child;
    }

    const nested = findElement(child.props.children, matches);

    if (nested !== null) {
      return nested;
    }
  }

  return null;
}

/** 地図の children とその子孫に、`data-*` の属性 `attribute` を持つ要素があるかを返す。 */
export function hasChildWithData(attribute: string): boolean {
  return (
    findElement(
      lastProps().children,
      (element) => attribute in element.props,
    ) !== null
  );
}

/**
 * 地図の children とその子孫の要素から `type` の要素を 1 つ返す。
 * 無ければ null を返す。
 */
export function childOfType(type: unknown): ReactElement | null {
  return findElement(lastProps().children, (element) => element.type === type);
}

/**
 * 地図の children にある `type` の要素の props を返す。
 * `type` の要素が無ければ throw する。
 */
export function getChildProps<P extends object>(
  type: JSXElementConstructor<P>,
): P {
  const child = childOfType(type);

  if (!isValidElement<P>(child)) {
    throw new Error(`地図の children に ${type.name} が無い`);
  }

  return child.props;
}
