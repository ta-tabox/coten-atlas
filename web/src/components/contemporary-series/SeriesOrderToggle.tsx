/**
 * 同じ時代のシリーズを並べる順を、年代が近い順と古い順から選ぶトグルを描く部品を置く。
 * どちらの順を選んでいるかも、並べ替えも持たず、使う側が持つ。
 */

import ToggleBackground from "@/components/shared/ToggleBackground";
import ToggleButton from "@/components/shared/ToggleButton";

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
    <fieldset className="relative isolate grid w-fit grid-cols-[auto_auto] rounded-control bg-fill p-0.5 font-body">
      <legend className="sr-only">並べる順</legend>
      <ToggleBackground
        isSecondSelected={isByStartYear}
        className="rounded-full"
      />
      <ToggleButton
        label="年代が近い順"
        count={null}
        size="small"
        isSelected={!isByStartYear}
        onPress={() => onChange(false)}
      />
      <ToggleButton
        label="古い順"
        count={null}
        size="small"
        isSelected={isByStartYear}
        onPress={() => onChange(true)}
      />
    </fieldset>
  );
}
