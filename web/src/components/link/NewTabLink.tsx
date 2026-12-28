"use client";

/**
 * サイトの外のページを別タブで開き、押すと波を出して、しばらくの間 `data-pressed` を付けるリンクの部品を置く。
 * 文字やマークの並びと、押している間の見た目は持たず、使う側が `children` と `className` で渡す。
 */

import { type ComponentProps, useEffect, useState } from "react";
import PressRipple from "@/components/press-ripple/PressRipple";
import { getRippleOrigin } from "@/components/press-ripple/ripple-origin";
import { usePressRipple } from "@/components/press-ripple/use-press-ripple";

/**
 * 押してから `data-pressed` を外すまでの時間（ミリ秒）。
 *
 * 波が広がり終える `--animate-ripple` の時間より長くする。
 */
export const PRESSED_MS = 600;

type NewTabLinkProps = Pick<
  ComponentProps<"a">,
  "href" | "className" | "children"
>;

/**
 * `href` を別タブで開くリンクを描き、押すと押した位置から波を出して、`PRESSED_MS` の間 `data-pressed` を付ける。
 * 波は中身の後ろに描くので、中身の形と色は変わらない。
 * 動きを減らす設定の端末では波を出さない。
 *
 * noopener は開いたページに window.opener を渡さず、noreferrer は開いた先へ Referer ヘッダを送らない。
 */
export default function NewTabLink({
  href,
  className = "",
  children,
}: NewTabLinkProps) {
  // 動きを減らす設定では波が出ないので、矢印と下線と地の色が読む状態は、波の有無と別に持つ。
  const [isPressed, setIsPressed] = useState(false);
  const { origin, startRipple, clearRipple } = usePressRipple();

  // タイマーは画面から消えたリンクでも進むので、出し直したリンクに押した見た目と波は残らない。
  useEffect(() => {
    if (!isPressed) {
      return;
    }

    const timer = setTimeout(() => setIsPressed(false), PRESSED_MS);

    return () => clearTimeout(timer);
  }, [isPressed]);

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`relative isolate ${className}`}
      data-pressed={isPressed || undefined}
      onClick={(event) => {
        setIsPressed(true);
        startRipple(getRippleOrigin(event));
      }}
    >
      {children}
      {/* 中身の外へはみ出す矢印を切らないよう、波はリンクでなく専用の要素で切り取る。 */}
      {isPressed && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[inherit]"
        >
          <PressRipple origin={origin} onEnd={clearRipple} />
        </span>
      )}
    </a>
  );
}
