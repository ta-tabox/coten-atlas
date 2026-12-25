/**
 * 同じ時代のシリーズを並べる順を、年代が近い順と古い順から選ぶトグルを描く部品を置く。
 * どちらの順を選んでいるかも、並べ替えも持たず、使う側が持つ。
 */

import Toggle from "@/components/toggle/Toggle";

type SeriesOrderToggleProps = {
  /**
   * 古い順を選んでいるか。
   * false なら、年代が近い順を選んでいる。
   */
  isByStartYear: boolean;
  onChange: (isByStartYear: boolean) => void;
};

/** 2 つの順のボタンを灰色の枠に並べて描き、選んでいない順を押すと `onChange` を呼ぶ。 */
export default function SeriesOrderToggle({
  isByStartYear,
  onChange,
}: SeriesOrderToggleProps) {
  return (
    <fieldset>
      <legend className="sr-only">並べる順</legend>
      <Toggle
        variant="small"
        options={[
          { label: "年代が近い順", count: null },
          { label: "古い順", count: null },
        ]}
        isSecondSelected={isByStartYear}
        onChange={onChange}
      />
    </fieldset>
  );
}
