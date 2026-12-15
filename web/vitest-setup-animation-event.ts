/**
 * jsdom に無い `AnimationEvent` を、React を読み込む前に足す準備。
 * 部品の動きの終わり（`onAnimationEnd`）を受ける処理を、テストが `fireEvent.animationEnd` で動かせるようにする。
 *
 * React は読み込まれた時点で `AnimationEvent` の有無を見て、無ければ動きの終わりを WebKit の接頭辞の付いたイベント名で待つ。
 * そのため、この準備は React を読み込む `vitest-setup.ts` より前に読ませる。
 */

if (typeof globalThis.AnimationEvent === "undefined") {
  globalThis.AnimationEvent =
    class AnimationEvent extends Event {} as typeof globalThis.AnimationEvent;
}
