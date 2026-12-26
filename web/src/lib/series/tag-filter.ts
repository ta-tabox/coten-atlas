/**
 * タグで一覧パネルと地図を絞り込む純関数を置く。
 * 選んだタグの状態とタグを並べる描画は持たず、`MapCanvas` と `SeriesPanelTagFilter` が持つ。
 *
 * 例えば「戦争」を選ぶと、`getTaggedSeries` が「戦争」を持つシリーズだけを残し、一覧パネルはそのシリーズだけを並べ、地図は `@/lib/map/loci` の `lociForSeries` がそのシリーズの点だけを残して描く。
 * 一覧パネルと地図を同じ絞ったシリーズから作るので、パネルに並ぶシリーズと地図の点が食い違わない。
 */

import type { Series, SeriesList } from "@/lib/schema/series";

/** `getPanelTags` が作り、`SeriesPanelTagFilter` が並べる、タグ 1 つとそのタグを持つシリーズの数。 */
export type PanelTag = {
  tag: string;
  seriesCount: number;
};

/**
 * 一覧パネルに並ぶシリーズ（`seriesOnMap`）の `tags` を、そのタグを持つシリーズの数の降順で返す。
 * 数が同じタグは、`seriesOnMap` を走査して先に現れた方を前に置く。
 * `selectedTags` のうち `seriesOnMap` のどのシリーズも持たないタグは、数を 0 として末尾へ足す。
 *
 * `seriesOnMap` には `selectedTags` で絞り込んだ後のシリーズを渡すので、並ぶタグは選んだタグと一緒に選べるものだけになり、数はそのタグを足したときに残るシリーズの数になる。
 * 絞り込んだ区画が空になっても選んだタグを押して外せるように、選んだタグは必ず並べる。
 */
export function getPanelTags(
  seriesOnMap: readonly Series[],
  selectedTags: readonly string[],
): PanelTag[] {
  const tags = [...new Set(seriesOnMap.flatMap((series) => series.tags))];

  const counted = tags
    .map((tag) => ({
      tag,
      seriesCount: seriesOnMap.filter((series) => series.tags.includes(tag))
        .length,
    }))
    .toSorted((a, b) => b.seriesCount - a.seriesCount);
  const missingSelected = selectedTags
    .filter((tag) => !tags.includes(tag))
    .map((tag) => ({ tag, seriesCount: 0 }));

  return [...counted, ...missingSelected];
}

/**
 * `seriesList` のうち、選択中のタグ（`selectedTags`）をすべて持つシリーズを返す。
 * 選択中のタグが無ければ `seriesList` をそのまま返す。
 *
 * 残したシリーズの順序は `seriesList` のまま変えない。
 * `listPanelSeries` は開始の年で並べ替え、同じ年のシリーズは渡された順を保つので、一覧パネルで同じ年に始まるシリーズは絞る前と同じ順に並ぶ。
 */
export function getTaggedSeries(
  seriesList: SeriesList,
  selectedTags: readonly string[],
): SeriesList {
  if (selectedTags.length === 0) {
    return seriesList;
  }

  return seriesList.filter((series) =>
    selectedTags.every((tag) => series.tags.includes(tag)),
  );
}

/**
 * `selectedTags` に `tag` があれば外し、無ければ末尾へ足した配列を返す。
 * `selectedTags` は書き換えない。
 */
export function getToggledTags(
  selectedTags: readonly string[],
  tag: string,
): string[] {
  if (selectedTags.includes(tag)) {
    return selectedTags.filter((selectedTag) => selectedTag !== tag);
  }

  return [...selectedTags, tag];
}
