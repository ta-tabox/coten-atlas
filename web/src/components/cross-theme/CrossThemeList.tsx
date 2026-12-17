"use client";

/**
 * 横断テーマのモードで、地図へ戻るボタン・見出し・横断テーマのシリーズの列を描く部品を置く。
 * 外枠は持たず、デスクトップの幅は `CrossThemePanel`、スマホの幅はシートが持つ。
 *
 * 選択を保持しない。
 * 選択中のシリーズは props で受け取り、押されたシリーズの id は `onSelect`、地図へ戻る押下は `onClose` で返す。
 */

import ChevronLeftIcon from "@/components/icons/ChevronLeftIcon";
import SeriesPanelItem from "@/components/series-panel/SeriesPanelItem";
import type { Series } from "@/lib/schema/series";

type CrossThemeListProps = {
  /** `listCrossThemeSeries` が返した、位置なしのシリーズ。 */
  seriesList: Series[];
  /** 選択が無ければ null。 */
  selectedSeriesId: string | null;
  onSelect: (seriesId: string) => void;
  onClose: () => void;
};

/** 「地図に戻る」のボタンと見出しの下に、横断テーマのシリーズを一覧の行と同じ見た目で縦に並べる。 */
export default function CrossThemeList({
  seriesList,
  selectedSeriesId,
  onSelect,
  onClose,
}: CrossThemeListProps) {
  return (
    <div data-cross-theme-list className="flex min-h-0 flex-col">
      <div className="shrink-0 border-b border-rule px-4 pb-2">
        <button
          type="button"
          onClick={onClose}
          className="-ml-1.5 flex h-8 cursor-pointer items-center gap-0.5 rounded-control pr-2.5 pl-1 text-[0.875rem] font-medium text-point hover:bg-point/10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-point"
        >
          <ChevronLeftIcon className="size-4.5" />
          地図に戻る
        </button>
        <h2 className="mt-1 flex items-baseline gap-2 font-heading text-[1.05rem] font-bold text-heading">
          横断テーマ
          <span className="text-[0.75rem] font-normal text-ink-muted tabular-nums">
            {seriesList.length}件
          </span>
        </h2>
        <p className="mt-0.5 text-[0.8125rem] text-ink-muted">
          場所や時代をまたいで、一つのテーマの歴史をたどるシリーズです。
        </p>
      </div>

      {/* overflow-y-auto だけを指定すると CSS が横の overflow も auto に変えて横スクロールバーが出るので、overflow-x-hidden を明示する。 */}
      <ul className="mx-2 flex min-h-0 flex-col divide-y divide-rule overflow-x-hidden overflow-y-auto overscroll-contain stable-scrollbar pt-1">
        {seriesList.map((series) => (
          <li key={series.id}>
            <SeriesPanelItem
              series={series}
              isSelected={series.id === selectedSeriesId}
              onSelect={onSelect}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
