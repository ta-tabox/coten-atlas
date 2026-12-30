/**
 * エピソード 1 回を、配信基盤ごとに別タブで開くリンクの並びを描く部品を置く。
 *
 * 開く URL は回の `links` だけから取り、`links` に URL を持たない基盤は描かない。
 * 番組全体のページを代わりに開くと、利用者は遷移先で目的の回を探すことになるので、URL を持たない基盤は何も開かない。
 * Apple Podcasts の規定は、形と大きさの揃ったアイコンの並びの中でだけアイコン単体を認めるので、マークはどの基盤も同じ 32px の角丸の四角で描く。
 * 32px は、Spotify の四角の中のマークが規定の最小の 21px になる大きさである。
 */

import type { ComponentType } from "react";
import ApplePodcastsIcon from "@/components/icons/ApplePodcastsIcon";
import ArrowUpRightIcon from "@/components/icons/ArrowUpRightIcon";
import SpotifyIcon from "@/components/icons/SpotifyIcon";
import NewTabLink from "@/components/link/NewTabLink";
import Tooltip from "@/components/tooltip/Tooltip";
import type { Episode } from "@/lib/schema/episode";
import { PLATFORMS, type Platform } from "@/lib/schema/link";

/** 配信基盤ごとの、リンクの名前に使う基盤名。 */
const PLATFORM_NAMES: Record<Platform, string> = {
  spotify: "Spotify",
  "apple-podcasts": "Apple Podcasts",
};

const PLATFORM_ICONS: Record<
  Platform,
  ComponentType<{ className?: string }>
> = {
  spotify: SpotifyIcon,
  "apple-podcasts": ApplePodcastsIcon,
};

/** エピソード（`episode`）を配信基盤ごとに開くリンクを、ホバーで右上へずれる矢印を各マークの右上に添えて、横一列に描く。 */
export default function ListenLinks({
  episode,
}: {
  episode: Pick<Episode, "links">;
}) {
  return (
    // 右端のマークの矢印は、マークの外へ 4px、ホバーでさらに 2px はみ出すので、その分の余白を右に取る。
    <ul className="flex flex-none items-center pr-1.5">
      {PLATFORMS.map((platform) => {
        const url = episode.links[platform];

        if (url === undefined) {
          return null;
        }

        const Icon = PLATFORM_ICONS[platform];

        // 地図の選択状態を残すため、配信基盤のページは別タブで開く。
        return (
          <li key={platform}>
            <Tooltip text={`${PLATFORM_NAMES[platform]} で開く`}>
              <NewTabLink
                href={url}
                // 動きを減らす設定では波が出ないので、押してから `PRESSED_MS` の間は地の色を出す。
                className="group flex size-11 items-center justify-center rounded-control focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:data-pressed:bg-action-fill/20"
              >
                <Icon className="size-8" />
                {/* 配信基盤の規定がマークの改変を禁じるので、矢印はマークに重ねず、マークの外の右上の隅に置く。 */}
                <ArrowUpRightIcon className="absolute -top-1 -right-1 size-2.5 text-ink-muted" />
                {/* マークは aria-hidden なので、基盤名と別タブで開くことをスクリーンリーダーには文字で伝える。 */}
                <span className="sr-only">
                  {PLATFORM_NAMES[platform]}（新しいタブで開く）
                </span>
              </NewTabLink>
            </Tooltip>
          </li>
        );
      })}
    </ul>
  );
}
