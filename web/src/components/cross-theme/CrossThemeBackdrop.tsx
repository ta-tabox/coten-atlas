"use client";

/**
 * 横断テーマのモードの間、地図を暗く覆い、地図への押下を受け止める層を描く部品を置く。
 * 地図の操作を止める props は持たず、`MapCanvas` が地図へ渡す。
 */

import { useEffect } from "react";

type CrossThemeBackdropProps = {
  /** 層の押下と Escape キーで呼ぶ。 */
  onClose: () => void;
};

/**
 * 地図を暗い色で覆う。
 * 層を押すか、描いている間に Escape キーを押すと `onClose` を呼ぶ。
 */
export default function CrossThemeBackdrop({
  onClose,
}: CrossThemeBackdropProps) {
  useEffect(() => {
    function closeOnEscape(event: KeyboardEvent): void {
      if (event.key === "Escape") {
        onClose();
      }
    }

    document.addEventListener("keydown", closeOnEscape);

    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);

  // キーボードでは Escape キーと一覧の「地図に戻る」が同じ操作を持つので、層そのものはフォーカスを受けない。
  return (
    <div
      data-cross-theme-backdrop
      aria-hidden="true"
      onClick={onClose}
      className="size-full bg-ink/45"
    />
  );
}
