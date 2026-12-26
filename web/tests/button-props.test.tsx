/**
 * `Button` の props の型が、`isActive` の誤った渡し方を拒否することのテストを置く。
 *
 * 判定するのは `tsc` で、拒否されるはずの行が型検査を通ると `@ts-expect-error` が失敗する。
 */

import { describe, expect, it } from "vitest";
import PressRippleButton from "@/components/press-ripple/PressRippleButton";
import Button from "@/components/shared/Button";

/** `PressRippleButton` に渡す、波を出すだけの `onPress`。 */
const onPress = () => true;

describe("Button の isActive", () => {
  it("aria-expanded か aria-pressed を添えた副のボタンは型検査を通る", () => {
    const accepted = [
      <Button key="expanded" size="small" isActive aria-expanded />,
      <Button key="pressed" size="icon" isActive={undefined} aria-pressed />,
      <PressRippleButton
        key="ripple"
        as={Button}
        size="small"
        isActive
        aria-expanded
        onPress={onPress}
      />,
    ];

    expect(accepted).toHaveLength(3);
  });

  it("aria-* の無いボタンと、副でないボタンは型検査で失敗する", () => {
    const rejected = [
      // @ts-expect-error `aria-expanded` も `aria-pressed` も無い
      <Button key="bare" size="small" isActive />,
      // @ts-expect-error 副でない種類は `isActive` を受け付けない
      <Button
        key="primary"
        variant="primary"
        size="small"
        isActive
        aria-pressed
      />,
      // @ts-expect-error `as={Button}` でも `aria-*` が要る
      <PressRippleButton
        key="ripple-bare"
        as={Button}
        size="small"
        isActive
        onPress={onPress}
      />,
      // @ts-expect-error `as={Button}` でも副でない種類は受け付けない
      <PressRippleButton
        key="ripple-primary"
        as={Button}
        variant="primary"
        size="small"
        isActive
        aria-pressed
        onPress={onPress}
      />,
    ];

    expect(rejected).toHaveLength(4);
  });
});
