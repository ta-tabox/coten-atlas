"use client";

/**
 * 選ばれたシリーズ 1 件の詳細カードの中身を描く部品を置く。
 * 外枠は持たない。
 *
 * 取得も絞り込みもせず、props で受け取った値だけを表示する。
 *
 * MapLibre の Popup を使わない理由は docs/adr/20260831-map-dom-boundary.md が正。
 */

import type { ReactNode } from "react";
import type { SeriesDetailValues } from "@/components/screen/layout-values";
import EpisodeRow from "@/components/series-detail/EpisodeRow";
import RelatedSeriesSection from "@/components/series-detail/RelatedSeriesSection";
import SeriesLabels from "@/components/series-detail/SeriesLabels";
import SeriesPeriod from "@/components/series-detail/SeriesPeriod";
import SeriesPlace from "@/components/series-detail/SeriesPlace";
import YouTubeChannelLink from "@/components/series-detail/YouTubeChannelLink";
import { EPISODES_KIND, type EpisodesState } from "@/lib/episodes";
import { TIME_RANGE_UNTIMED } from "@/lib/schema/series";

/**
 * 枠（`SeriesDetailCard` の `aside` か、シート）の `aria-labelledby` が参照する、`h2` の id。
 * 同時に開くカードは 1 枚なので固定値でよい。
 */
export const SERIES_DETAIL_TITLE_ID = "series-detail-title";

/** エピソードの一覧の代わりに表示する 1 行の className。 */
const NOTE_CLASS = "mt-2 text-[0.9rem] text-ink-muted";

/**
 * エピソードの区画を、`state` ごとに別の内容で表示する。
 * `loading` と `error` と 0 件には、それぞれ違う文言を出す。
 *
 * 三つとも一覧が出ない同じ見た目になるので、文言を共有すると取得の失敗が「まだ配信されていない」と読める。
 */
function EpisodeList({ state }: { state: EpisodesState }) {
  if (state.kind === EPISODES_KIND.loading) {
    return <p className={NOTE_CLASS}>エピソードを読み込んでいます。</p>;
  }

  if (state.kind === EPISODES_KIND.error) {
    return (
      <p className={NOTE_CLASS}>エピソードの一覧を読み込めませんでした。</p>
    );
  }

  if (state.episodes.length === 0) {
    return (
      <p className={NOTE_CLASS}>配信一覧にこのシリーズの回はまだありません。</p>
    );
  }

  return (
    <ol className="divide-y divide-rule text-[0.9rem]">
      {state.episodes.map((episode) => (
        <li key={episode.guid}>
          <EpisodeRow episode={episode} />
        </li>
      ))}
    </ol>
  );
}

type SeriesDetailBodyProps = SeriesDetailValues & {
  onSelect: (seriesId: string) => void;
  /** 見出しの上に置く、詳細の操作の行で、無ければ null。 */
  navigation: ReactNode | null;
  /** 見出しの右端に置く、詳細を閉じるボタンで、無ければ null。 */
  closeButton: ReactNode | null;
};

/** `series` の詳細カードの中身を、上から下へ縦に並べて描く。 */
export default function SeriesDetailBody({
  series,
  placeName,
  episodes,
  relatedSeries,
  onSelect,
  navigation,
  closeButton,
}: SeriesDetailBodyProps) {
  const period =
    series.timeRange === TIME_RANGE_UNTIMED ? null : (
      <SeriesPeriod timeRange={series.timeRange} />
    );
  const place = placeName === null ? null : <SeriesPlace name={placeName} />;

  return (
    <>
      {navigation}
      <header className="flex items-start gap-3 border-b border-rule pb-3">
        <div className="grow">
          <h2
            id={SERIES_DETAIL_TITLE_ID}
            data-sheet-peek-end={
              period === null && place === null ? true : undefined
            }
            className="font-heading text-[1.2rem] font-bold text-heading"
          >
            {series.title}
          </h2>

          {/* 年代と地名の間の縦線は、後ろの要素の ::before が持つ。幅に収まらなければ、縦線を地名の先頭に付けたまま折り返す。 */}
          {/* data-sheet-peek-end を持つ要素の下端までが、スマホの幅の詳細のシートの era の段の高さになる。 */}
          {(period !== null || place !== null) && (
            <p
              data-sheet-peek-end
              className="mt-1 flex flex-wrap text-[0.85rem] text-ink-muted [&>*+*]:before:content-['｜']"
            >
              {period}
              {place}
            </p>
          )}
          <SeriesLabels series={series} />
        </div>

        {closeButton}
      </header>

      {/*
        エピソードと関連するシリーズは一つの縦のスクロールに並べ、各区画の見出しはスクロールしても上端に残す。
        シリーズ名と年代はスクロールの外に置くので、エピソードの多いシリーズでも画面の外に出ない。
        overflow-y-auto だけを指定すると CSS が横の overflow も auto に変えて横スクロールバーが出るので、overflow-x-hidden を明示する。
      */}
      <div className="min-h-0 overflow-x-hidden overflow-y-auto overscroll-contain stable-scrollbar pr-1.5">
        <section>
          <div className="sticky top-0 z-10 flex items-center justify-between gap-2 bg-paper pt-4 pb-2">
            <h3 className="font-heading text-[0.85rem] tracking-[0.04em] text-ink-muted">
              エピソード
            </h3>
            <YouTubeChannelLink />
          </div>

          <EpisodeList state={episodes} />
        </section>

        <RelatedSeriesSection
          relatedSeries={relatedSeries}
          onSelect={onSelect}
        />
      </div>
    </>
  );
}
