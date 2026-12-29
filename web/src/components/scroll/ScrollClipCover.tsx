/**
 * スクロールの枠の上端の線を、枠の外から覆う部品を置く。
 * 枠そのものは持たず、使う側が `ScrollClipCover` を枠の前に置く。
 *
 * 枠の中身と、枠の中で上端に留まる見出しは、枠の上端で別々に切り取られる。
 * 上端が画素の途中に来ると、見出しがその画素を覆いきれず、下を通る中身が薄く見える。
 * 見出しをどれだけ上へ伸ばしても同じ線で切り取られるので、枠の外の要素で覆う。
 */

/**
 * 枠の上端の上下 1px を背景の色で覆い、場所は取らない。
 * 上下の負の余白で場所を打ち消すので、余白が相殺されない flex の子として使う。
 */
export default function ScrollClipCover() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none relative z-20 -my-px h-0.5 flex-none bg-paper"
    />
  );
}
