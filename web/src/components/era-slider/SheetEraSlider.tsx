"use client";

/**
 * スマホの幅のシートに置く era スライダーを、選択中は見出しに「歴史上の位置」を置いて描く部品を置く。
 * スライダーの本体は `EraSlider` が描き、この部品は選択の有無で見出しに置くものを決めるだけを持つ。
 *
 * 選択中の題名と期間と選択の解除は、同じシートの詳細が出すので、見出しには置かない。
 */

import type { ComponentProps } from "react";
import EraSlider from "@/components/era-slider/EraSlider";
import EraSliderPositionLabel from "@/components/era-slider/EraSliderPositionLabel";
import { ZOOMED_ERA_COUNT } from "@/lib/era/view";

type SheetEraSliderProps = Pick<
  ComponentProps<typeof EraSlider>,
  | "eras"
  | "presentEnd"
  | "position"
  | "onPositionChange"
  | "lockedWindow"
  | "onClose"
  | "isCloseShown"
> & {
  isSelected: boolean;
};

/** 選択中は見出しに「歴史上の位置」を置き、選択が無ければ年の範囲だけを置いた era スライダーを描く。 */
export default function SheetEraSlider({
  isSelected,
  ...sliderProps
}: SheetEraSliderProps) {
  return (
    <EraSlider
      {...sliderProps}
      zoomedEraCount={ZOOMED_ERA_COUNT.mobile}
      selectionHeading={isSelected ? <EraSliderPositionLabel /> : null}
      selectionAction={null}
    />
  );
}
