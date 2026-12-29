/**
 * 両端の年を含む年の範囲の型を置く。
 */

/**
 * 始まりの年（`start`）から終わりの年（`end`）までの、両端の年を含む年の範囲。
 * `start` が `end` より大きい範囲は、1 年も含まない。
 *
 * カレントウィンドウとシリーズの `timeRange` のどちらも、この形で比べる。
 * `seriesTimeRangeSchema` から導かないのは、スキーマが逆転した範囲を拒否し、目盛りを置ける年が無い範囲をこの型で表せなくなるためである。
 */
export type YearRange = {
  start: number;
  end: number;
};
