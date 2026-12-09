/**
 * エピソード 1 回を、配信基盤ごとに別タブで開くリンクの並びを描く部品を置く。
 *
 * 開く URL は回の `links` だけから取り、`links` に URL を持たない基盤は、マークを置かず、押せない空き枠を描く。
 * 番組全体のページを代わりに開くと、利用者は遷移先で目的の回を探すことになるので、URL を持たない基盤は何も開かない。
 * Apple Podcasts の規定は、形と大きさの揃ったアイコンの並びの中でだけアイコン単体を認めるので、マークはどの基盤も同じ 32px の角丸の四角で描く。
 * 32px は、Spotify の四角の中のマークが規定の最小の 21px になる大きさである。
 */

import type { ComponentType } from "react";
import ApplePodcastsIcon from "@/components/icons/ApplePodcastsIcon";
import ArrowUpRightIcon from "@/components/icons/ArrowUpRightIcon";
import SpotifyIcon from "@/components/icons/SpotifyIcon";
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
    <ul className="flex flex-none items-center">
      {PLATFORMS.map((platform) => {
        const url = episode.links[platform];

        if (url === undefined) {
          return (
            <li key={platform}>
              {/*
                配信基盤の規定がマークの色と不透明度の改変を禁じるので、マークを薄くして描かず、同じ大きさの空き枠だけを置く。
                空き枠はリンクでない span なので、押せず、フォーカスも当たらない。
              */}
              <span
                aria-disabled="true"
                data-unavailable-platform={platform}
                title={`この回は ${PLATFORM_NAMES[platform]} のリンクがありません`}
                className="flex size-10 items-center justify-center"
              >
                <span className="size-8 rounded-mark border border-dashed border-rule" />
                <span className="sr-only">
                  {PLATFORM_NAMES[platform]}（この回のリンクはありません）
                </span>
              </span>
            </li>
          );
        }

        const Icon = PLATFORM_ICONS[platform];

        return (
          <li key={platform}>
            <a
              href={url}
              title={`${PLATFORM_NAMES[platform]} で開く`}
              // 地図の選択状態を残すため、配信基盤のページは別タブで開く。
              // noopener は開いたページに window.opener を渡さず、noreferrer は配信基盤へ Referer ヘッダを送らない。
              target="_blank"
              rel="noopener noreferrer"
              className="group relative flex size-10 items-center justify-center rounded-control focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-point"
            >
              <Icon className="size-8" />
              {/* 配信基盤の規定がマークの改変を禁じるので、矢印はマークに重ねず、マークの外の右上の隅に置く。 */}
              <ArrowUpRightIcon className="absolute -top-1 -right-1 size-2.5 text-ink-muted transition-transform duration-200 ease-tap group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none" />
              {/* マークは aria-hidden なので、基盤名と別タブで開くことをスクリーンリーダーには文字で伝える。 */}
              <span className="sr-only">
                {PLATFORM_NAMES[platform]}（新しいタブで開く）
              </span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}
