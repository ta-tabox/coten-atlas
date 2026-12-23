"use client";

/**
 * シリーズに割り当てられたエピソードの一覧を、取得の状態に応じて描く部品を置く。
 * 1 回分の行は持たず、`EpisodeRow` が持つ。
 */

import EpisodeRow from "@/components/series-detail/EpisodeRow";
import { EPISODES_KIND, type EpisodesState } from "@/lib/episodes";

/**
 * 並べるエピソードが無いときに一覧の代わりに出す文を、取得の状態（`state`）から返す。
 *
 * 取得の途中・失敗・0 件はどれも一覧が出ない同じ見た目になるので、文言を共有すると取得の失敗が「まだ配信されていない」と読める。
 */
function getEpisodesNote(state: EpisodesState): string {
  if (state.kind === EPISODES_KIND.loading) {
    return "エピソードを読み込んでいます。";
  }

  if (state.kind === EPISODES_KIND.error) {
    return "エピソードの一覧を読み込めませんでした。";
  }

  return "配信一覧にこのシリーズの回はまだありません。";
}

type EpisodeListProps = {
  state: EpisodesState;
  /** 各行の `EpisodeRow` へそのまま渡す。 */
  onBeforeOpenLinks: (() => Promise<boolean> | null) | null;
};

/** 取得したエピソードを 1 回 1 行で並べ、並べるエピソードが無ければ `state` に応じた文を出す。 */
export default function EpisodeList({
  state,
  onBeforeOpenLinks,
}: EpisodeListProps) {
  if (state.kind !== EPISODES_KIND.loaded || state.episodes.length === 0) {
    return (
      <p className="mt-2 text-[0.9rem] text-ink-muted">
        {getEpisodesNote(state)}
      </p>
    );
  }

  return (
    <ol className="divide-y divide-rule text-[0.9rem]">
      {state.episodes.map((episode) => (
        <li key={episode.guid}>
          <EpisodeRow episode={episode} onBeforeOpenLinks={onBeforeOpenLinks} />
        </li>
      ))}
    </ol>
  );
}
