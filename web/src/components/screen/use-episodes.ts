"use client";

/**
 * 配信した `episodes.json` の取得の状態を持つフックを置く。
 * 取得と検査は持たず、`@/lib/episodes` の `fetchEpisodes` が持つ。
 *
 * 取得はマウントした直後に一度だけ始める。
 * 詳細カードを開いてから取得を始めると、クリックのたびに 750 件を超える JSON の到着を待つ。
 */

import { useEffect, useState } from "react";
import {
  EPISODES_KIND,
  type EpisodesState,
  fetchEpisodes,
} from "@/lib/episodes";

/** 配信したエピソードの全件の取得の状態を返す。 */
export function useEpisodes(): EpisodesState {
  const [episodes, setEpisodes] = useState<EpisodesState>({
    kind: EPISODES_KIND.loading,
  });

  useEffect(() => {
    let mounted = true;

    void fetchEpisodes().then((fetched) => {
      if (mounted) {
        setEpisodes(fetched);
      }
    });

    // アンマウント後に setEpisodes を呼ばない。
    return () => {
      mounted = false;
    };
  }, []);

  return episodes;
}
