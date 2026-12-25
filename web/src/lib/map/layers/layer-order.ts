/**
 * シリーズのレイヤの重なりの順を固定する、描画されない境目のレイヤの定義を置く。
 * 点・クラスター・輪のレイヤの定義は持たず、同じディレクトリのレイヤごとのモジュールが持つ。
 *
 * react-map-gl の `<Layer>` は、`beforeId` が無ければ、地図へ足された時点で一番上に載る。
 * source に付いたレイヤは、React の StrictMode の effect の再実行などで外れて足し直されるので、足す順だけでは重なりの順が決まらない。
 * 境目は source を持たず、シリーズのレイヤより先に地図へ足されるので、足し直されるレイヤの `beforeId` に指せる。
 */

/**
 * 下から順に、選択中でない点の上端と、クラスターの上端の境目のレイヤ。
 * 選択中でない点とクラスターのレイヤは、それぞれの上端の境目の id を `beforeId` に渡す。
 * 選択中の点と輪は、`beforeId` を渡さずに `clusterTop` より上へ載せる。
 */
export const LAYER_ORDER_BOUNDARIES = {
  unselectedTop: {
    id: "series-order-unselected-top",
    type: "background",
    layout: { visibility: "none" },
  },
  clusterTop: {
    id: "series-order-cluster-top",
    type: "background",
    layout: { visibility: "none" },
  },
} as const;
