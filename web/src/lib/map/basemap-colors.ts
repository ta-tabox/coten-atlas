/**
 * ベースマップのスタイルの JSON から、水域・陸地・境界・道路・地名の文字の色を公開画面の配色へ揃えたスタイルを作る純関数と、その色の定数を置く。
 * スタイルの取得は持たず、地図の部品が持つ。
 *
 * 取得したスタイルを描画の前に書き換える理由は `@/lib/map/basemap-labels` と同じである。
 * このモジュールは biome の設定で `maplibre-gl` の型を import できないので、スタイルを構造の型で受け、渡された型のまま返す。
 */

/**
 * ベースマップの色の表で、値の唯一の持ち主である。
 * MapLibre の paint だけが読む値で、CSS は読まないので、`globals.css` にトークンを持たない。
 */
export const BASEMAP_COLORS = {
  land: "#f9f7f2",
  water: "#dce6f2",
  boundary: "#aeb9c7",
  road: "#ece9e1",
  label: "#3b322c",
} as const;

type BasemapColorName = keyof typeof BASEMAP_COLORS;

/**
 * 色の名前ごとに、その色へ置き換えるレイヤの `id`。
 * 道路は、白い芯の線を残して縁の線と細い道だけを置き換える。
 * 芯まで同じ色にすると道が消える。
 * 一覧に無い `id` のレイヤと、上流が名前を変えたレイヤは書き換わらず、元の灰色のまま残る。
 */
const LAYER_IDS_BY_COLOR: Record<BasemapColorName, readonly string[]> = {
  land: ["background", "park", "landuse_residential", "landcover_wood"],
  water: ["water", "waterway"],
  boundary: ["boundary_2", "boundary_3", "boundary_disputed"],
  label: [
    "label_other",
    "label_village",
    "label_town",
    "label_state",
    "label_city",
    "label_city_capital",
    "label_country_3",
    "label_country_2",
    "label_country_1",
  ],
  road: [
    "tunnel_motorway_casing",
    "highway_path",
    "highway_minor",
    "highway_major_casing",
    "highway_motorway_casing",
    "highway_motorway_bridge_casing",
  ],
};

/** 色を置き換えるレイヤの種類ごとの、色を持つ paint の欄の名前。 */
const COLOR_PROPERTY_BY_TYPE: Record<string, string> = {
  background: "background-color",
  fill: "fill-color",
  line: "line-color",
  symbol: "text-color",
};

/** `toBasemapColorStyle` が読むレイヤの欄だけを持つ形。 */
type StyleLayer = {
  id: string;
  type: string;
  paint?: Record<string, unknown>;
};

/** レイヤの `id` から、置き換える色の名前を検索する表。 */
const COLOR_NAME_BY_LAYER_ID = new Map<string, BasemapColorName>(
  (Object.keys(LAYER_IDS_BY_COLOR) as BasemapColorName[]).flatMap((name) =>
    LAYER_IDS_BY_COLOR[name].map((id): [string, BasemapColorName] => [
      id,
      name,
    ]),
  ),
);

/**
 * `layer` が色を置き換える対象なら、paint の色の欄を `BASEMAP_COLORS` の値にした新しいレイヤを返す。
 * 対象でないレイヤは `layer` をそのまま返す。
 */
function toBasemapColorLayer<Layer extends StyleLayer>(layer: Layer): Layer {
  const name = COLOR_NAME_BY_LAYER_ID.get(layer.id);
  const property = COLOR_PROPERTY_BY_TYPE[layer.type];

  if (name === undefined || property === undefined) {
    return layer;
  }

  return {
    ...layer,
    paint: { ...layer.paint, [property]: BASEMAP_COLORS[name] },
  };
}

/**
 * `style` の水域・陸地・境界・道路・地名のレイヤの色を `BASEMAP_COLORS` に置き換えた、新しいスタイルを返す。
 * `style` は書き換えない。
 *
 * `style.layers` が配列でなければ throw する。
 */
export function toBasemapColorStyle<
  Style extends { layers: readonly StyleLayer[] },
>(style: Style): Style {
  return { ...style, layers: style.layers.map(toBasemapColorLayer) };
}
