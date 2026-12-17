"use client";

/**
 * シリーズの一覧パネルを、タグの絞り込みと、地図に出ているシリーズの区画と位置なしのシリーズの区画で表示し、シリーズの押下を選択として、タグの押下を絞り込みとして返す。
 *
 * 選択も絞り込みも保持しない。
 * 選択中のシリーズと絞り込みに使うタグは props で受け取り、押されたシリーズの id は `onSelect`、選び直したタグは `onSelectedTagsChange` で返す。
 * どのシリーズをどちらの区画に入れるかは `@/lib/map/series-panel` が決める。
 */

import { type ReactNode, useId, useState } from "react";
import { useClosingMotion } from "@/components/motion/use-closing-motion";
import SeriesPanelBody from "@/components/series-panel/SeriesPanelBody";
import CollapseButton from "@/components/shared/CollapseButton";
import type { SeriesPanelSections } from "@/lib/map/series-panel";
import type { PanelTag } from "@/lib/map/tag-filter";

type SeriesPanelProps = {
  /** 地図に出ている区画と、位置なしの区画に並べるシリーズ。 */
  sections: SeriesPanelSections;
  /** 選択が無ければ null。 */
  selectedSeriesId: string | null;
  onSelect: (seriesId: string) => void;
  /** タグのボタンを並べる順は配列の順。 */
  tags: PanelTag[];
  /**
   * 絞り込みに使っているタグ。
   * 絞り込んでいなければ空配列。
   */
  selectedTags: string[];
  /** タグが押されたときに押したタグを足し引きした配列を、絞り込みが解除されたときに空配列を渡して呼ぶ。 */
  onSelectedTagsChange: (tags: string[]) => void;
  /**
   * タグの絞り込みの帯の下に置く、横断テーマのモードに入るボタン。
   * null なら置かない。
   */
  crossThemeEntry: ReactNode;
  /**
   * 一覧を開いているか。
   * 地図の視野を一覧の幅だけずらす親が読むので、親が持つ。
   */
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
};

/**
 * タグの絞り込みと二つの区画を並べた一覧パネルを表示する。
 * 閉じている間は、一覧の代わりに開くボタンだけを出す。
 * 開閉を操作した後は、一覧が左上の角から広がって現れ、閉じるときに同じ角へ縮んで消えてから閉じる。
 */
export default function SeriesPanel({
  sections,
  selectedSeriesId,
  onSelect,
  tags,
  selectedTags,
  onSelectedTagsChange,
  crossThemeEntry,
  isOpen,
  onOpenChange,
}: SeriesPanelProps) {
  const titleId = useId();
  // ページを開いた直後は動かさず、開閉を操作した後だけ出る動きを付ける。
  const [hasToggled, setHasToggled] = useState(false);
  const { isClosing, close, finishClosing } = useClosingMotion(() => {
    setHasToggled(true);
    onOpenChange(false);
  });
  const panelEnterMotion = hasToggled ? "animate-sheet-expand" : "";
  const buttonEnterMotion = hasToggled ? "animate-panel-in" : "";

  return (
    <div data-series-panel className="flex min-h-0 flex-col font-body text-ink">
      {/* 閉じても外さず hidden にするのは、区画の開閉を開き直したときに残すため。 */}
      {/* 枠は一覧と開くボタンがそれぞれ持ち、開閉を操作した後は表示が切り替わるたびに、一覧は左上の角から広がり、開くボタンは薄い色から現れる。 */}
      <aside
        aria-labelledby={titleId}
        hidden={!isOpen}
        onAnimationEnd={finishClosing}
        className={`min-h-0 w-[18rem] max-w-full origin-top-left flex-col overflow-hidden rounded-box border border-rule bg-paper py-3 leading-[1.6] shadow-sm motion-reduce:animate-none ${isOpen ? "flex" : "hidden"} ${isClosing ? "animate-sheet-collapse" : panelEnterMotion}`}
      >
        <header className="flex items-center gap-3 border-b border-rule px-4 pb-2">
          <h2
            id={titleId}
            className="grow font-heading text-[1.05rem] font-bold text-heading"
          >
            コテンラジオのシリーズ
          </h2>

          <CollapseButton
            label="一覧を閉じる"
            direction="left"
            onClick={close}
            isExpanded={true}
          />
        </header>

        <SeriesPanelBody
          sections={sections}
          selectedSeriesId={selectedSeriesId}
          onSelect={onSelect}
          tags={tags}
          selectedTags={selectedTags}
          onSelectedTagsChange={onSelectedTagsChange}
          crossThemeEntry={crossThemeEntry}
        />
      </aside>
      {!isOpen && (
        <button
          type="button"
          onClick={() => {
            setHasToggled(true);
            onOpenChange(true);
          }}
          aria-expanded={false}
          className={`origin-top-left cursor-pointer rounded-box border border-rule bg-paper px-4 py-2 text-left text-[0.9rem] font-bold shadow-sm focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-point motion-reduce:animate-none ${buttonEnterMotion}`}
        >
          シリーズ一覧を開く
        </button>
      )}
    </div>
  );
}
