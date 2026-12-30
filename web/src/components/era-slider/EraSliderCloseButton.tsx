"use client";

/**
 * era スライダーの見出しの右端に置く、スライダーを閉じるボタンを描く部品を置く。
 * 閉じる動作は持たず、呼び出し側が `onClose` で決める。
 */

import EraSliderIconButton from "@/components/era-slider/EraSliderIconButton";
import CloseIcon from "@/components/icons/CloseIcon";

type EraSliderCloseButtonProps = {
  /** false の間は、幅を 0 に縮めて透明にし、押せなくする。 */
  isShown: boolean;
  onClose: () => void;
};

/**
 * 幅と透明度を動かしながら現れて消える、閉じるボタンを描く。
 * 隠すときに DOM から外すと、左隣の拡大のボタンの位置が動きなしで変わるので、置いたまま幅を縮める。
 */
export default function EraSliderCloseButton({
  isShown,
  onClose,
}: EraSliderCloseButtonProps) {
  return (
    // ボタンを出したときの `div` の幅は、`Button` の `icon` の大きさに合わせる。
    // 隠したときの -ml-1.5 は、ボタンを並べる間隔（gap-1.5）の分も詰める。
    <div
      data-testid="era-slider-close"
      inert={!isShown}
      className={`flex justify-end transition-[width,margin,opacity] duration-(--duration-sheet) ease-out-expo motion-reduce:transition-none ${isShown ? "w-control" : "-ml-1.5 w-0 opacity-0"}`}
    >
      <div className="shrink-0">
        <EraSliderIconButton
          label="時代スライダーを閉じる"
          onClick={onClose}
          icon={<CloseIcon className="size-control-icon" />}
        />
      </div>
    </div>
  );
}
