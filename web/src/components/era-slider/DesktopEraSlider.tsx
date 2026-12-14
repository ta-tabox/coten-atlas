"use client";

/**
 * デスクトップの幅の era スライダーを、選択中のシリーズの題名と「選択を解除」のボタンを見出しに置いて描く部品を置く。
 * スライダーの本体は `EraSlider` が描き、この部品は選択の有無で見出しに置くものを決めるだけを持つ。
 */

import type { ComponentProps } from "react";
import EraSlider from "@/components/era-slider/EraSlider";
import EraSliderDeselectButton from "@/components/era-slider/EraSliderDeselectButton";
import EraSliderSelectionTitle from "@/components/era-slider/EraSliderSelectionTitle";
import { ZOOMED_ERA_COUNT } from "@/lib/era/view";
import type { Series } from "@/lib/schema/series";

type DesktopEraSliderProps = Pick<
  ComponentProps<typeof EraSlider>,
  "eras" | "presentEnd" | "position" | "onPositionChange" | "lockedWindow"
> & {
  /** 選択が無ければ null。 */
  selectedSeries: Series | null;
  /** 押下を受けたら true、前の押下を待っていて受けなければ false を返す。 */
  onDeselect: () => boolean;
};

/** 選択中は見出しに題名と「選択を解除」を置き、選択が無ければ年の範囲だけを置いた era スライダーを描く。 */
export default function DesktopEraSlider({
  selectedSeries,
  onDeselect,
  ...sliderProps
}: DesktopEraSliderProps) {
  return (
    <EraSlider
      {...sliderProps}
      zoomedEraCount={ZOOMED_ERA_COUNT.desktop}
      selectionHeading={
        selectedSeries === null ? null : (
          <EraSliderSelectionTitle title={selectedSeries.title} />
        )
      }
      selectionAction={
        selectedSeries === null ? null : (
          <EraSliderDeselectButton onDeselect={onDeselect} />
        )
      }
      onClose={null}
    />
  );
}
