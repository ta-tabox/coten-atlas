/**
 * 取得と検査は `episodes.test.ts` が検証するので、`fetchEpisodes` をモックに差し替え、取得の状態だけを見る。
 */

import { act, renderHook } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { useEpisodes } from "@/components/screen/use-episodes";
import {
  EPISODES_KIND,
  type EpisodesResult,
  fetchEpisodes,
} from "@/lib/episodes";

vi.mock("@/lib/episodes", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/episodes")>()),
  fetchEpisodes: vi.fn(),
}));

it.each<EpisodesResult>([
  { kind: EPISODES_KIND.loaded, episodes: [] },
  { kind: EPISODES_KIND.error },
])(
  "取得が終わるまでは loading を返し、終わると取得の結果（$kind）を返す",
  async (fetched) => {
    vi.mocked(fetchEpisodes).mockResolvedValueOnce(fetched);
    const { result } = renderHook(() => useEpisodes());

    expect(result.current).toEqual({ kind: EPISODES_KIND.loading });

    // 取得の Promise が解決するまで待つ。
    await act(async () => {});

    expect(result.current).toBe(fetched);
  },
);
