"use client";

/**
 * ベースマップを表示できなかったことを伝え、ページの再読み込みを促す知らせの部品を置く。
 * 失敗の判定は持たず、地図の部品が持つ。
 */

import Button from "@/components/button/Button";

type BasemapErrorNoticeProps = {
  /** ページを読み直す処理で、呼ぶ側が渡す。 */
  onReload: () => void;
};

/** 地図を表示できなかった一文と、再読み込みのボタンを描く。 */
export default function BasemapErrorNotice({
  onReload,
}: BasemapErrorNoticeProps) {
  return (
    <div
      role="alert"
      className="flex items-center gap-4 rounded-box border border-frame bg-paper py-3 pr-3 pl-5 font-body text-ink shadow-panel"
    >
      <p>地図を表示できませんでした。</p>
      <Button variant="primary" size="medium" onClick={onReload}>
        再読み込み
      </Button>
    </div>
  );
}
