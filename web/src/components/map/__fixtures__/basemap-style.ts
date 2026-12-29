/**
 * ベースマップのスタイルの取得が返す値を、取得を差し替えるテストのために置く。
 */

/** 国名のレイヤ 1 つだけを持つスタイル。 */
export const BASEMAP_STYLE = {
  version: 8,
  sources: {},
  layers: [
    {
      id: "label_country_1",
      type: "symbol",
      source: "openmaptiles",
      layout: {
        "text-field": ["coalesce", ["get", "name_en"], ["get", "name"]],
      },
    },
  ],
};
