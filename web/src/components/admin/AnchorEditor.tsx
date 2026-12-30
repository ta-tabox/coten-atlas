"use client";

/**
 * 管理画面で、代表点の座標を地図のドラッグで直す画面を組み立てる部品を置く。
 * 例えば一覧でスパルタを選ぶと地図が代表点 `sparta-city` へ寄り、その円をドラッグして離すと座標が `catalog/loci.geojson` へ保存され、一覧のスパルタの行に変更前と変更後の座標と「元に戻す」が出る。
 * 変更前の座標は、最後のコミットの `catalog/loci.geojson` の値である。
 *
 * 事物の全件は、保存に成功した座標だけを反映した値をこの部品の state に持つ。
 * 保存に失敗したら state を変えないので、地図の円は動かす前の位置へ戻る。
 */

import { useState } from "react";
import AnchorDragLayer from "@/components/admin/map/AnchorDragLayer";
import EditorMap, { type PanTarget } from "@/components/admin/map/EditorMap";
import SeriesPicker from "@/components/admin/SeriesPicker";
import { patchLocus } from "@/lib/admin-api";
import { updateLocus } from "@/lib/catalog-editor/locus-patch";
import {
  listMovedLoci,
  type MovedLocus,
} from "@/lib/catalog-editor/moved-loci";
import type { LocusCollection } from "@/lib/schema/locus";
import type { LocusPatch } from "@/lib/schema/locus-patch";
import type { SeriesList } from "@/lib/schema/series";

type AnchorEditorProps = {
  /** 一覧に並べるシリーズの全件。 */
  seriesList: SeriesList;
  /** 管理画面を開いた時点の事物の全件。 */
  initialLoci: LocusCollection;
  /** 最後のコミットにある事物の全件で、変更前の座標として一覧に出す。 */
  committedLoci: LocusCollection;
};

/** 最後の保存の状態。 */
type SaveStatus =
  | { kind: "idle" }
  | { kind: "saving"; id: string }
  | { kind: "saved"; id: string }
  | { kind: "failed"; id: string; problems: string[] };

/** 保存の状態（`status`）を、画面に出す文にする。 */
function formatMessage(status: SaveStatus): string {
  switch (status.kind) {
    case "idle":
      return "シリーズを選び、地図の代表点をドラッグすると座標を保存する。";
    case "saving":
      return `${status.id} の座標を保存している。`;
    case "saved":
      return `${status.id} の座標を保存した。git diff catalog/ で差分を確かめる。`;
    case "failed":
      return `${status.id} の座標を保存しなかった。\n${status.problems.join("\n")}`;
  }
}

/** シリーズの一覧・代表点を動かす地図・保存の結果を重ねて描く。 */
export default function AnchorEditor({
  seriesList,
  initialLoci,
  committedLoci,
}: AnchorEditorProps) {
  const [loci, setLoci] = useState(initialLoci);
  const [selectedSeriesId, setSelectedSeriesId] = useState<string | null>(null);
  const [panTarget, setPanTarget] = useState<PanTarget | null>(null);
  const [status, setStatus] = useState<SaveStatus>({ kind: "idle" });

  const movedLociById = new Map(
    listMovedLoci(committedLoci, loci).map((moved) => [moved.id, moved]),
  );

  /** `seriesId` のシリーズを選び、代表点を持つならそこへ地図を寄せる。 */
  function select(seriesId: string): void {
    setSelectedSeriesId(seriesId);

    const anchorId = seriesList.find(
      (series) => series.id === seriesId,
    )?.anchor;
    const anchor = loci.features.find(
      (feature) => feature.properties.id === anchorId,
    );

    if (anchor !== undefined) {
      setPanTarget({ coordinates: anchor.geometry.coordinates });
    }
  }

  /** 書き換える要求（`patch`）を API へ送り、保存できたら事物の全件へ反映する。 */
  async function save(patch: LocusPatch): Promise<void> {
    setStatus({ kind: "saving", id: patch.id });

    const problems = await patchLocus(patch);

    if (problems.length > 0) {
      setStatus({ kind: "failed", id: patch.id, problems });
      return;
    }

    setLoci((current) => updateLocus(current, patch) ?? current);
    setStatus({ kind: "saved", id: patch.id });
  }

  return (
    <main className="relative">
      <EditorMap panTarget={panTarget}>
        <AnchorDragLayer
          loci={loci}
          selectedSeriesId={selectedSeriesId}
          onDrop={(patch) => void save(patch)}
        />
      </EditorMap>
      {/* 一覧は地図の左上に置き、高さを画面の下の結果の欄の上端までに収める。 */}
      <div className="absolute top-4 left-4 z-10 flex max-h-[calc(100dvh-10rem)] w-64 flex-col rounded-box border border-frame bg-paper p-2 font-body text-ink shadow-panel">
        <SeriesPicker
          seriesList={seriesList}
          selectedSeriesId={selectedSeriesId}
          movedLociById={movedLociById}
          onSelect={select}
          onReset={(moved: MovedLocus) =>
            void save({ id: moved.id, coordinates: moved.before })
          }
        />
      </div>
      {/* 保存の結果は地図の下部の中央に置く。 */}
      <p
        role="status"
        data-save-status={status.kind}
        className="absolute bottom-10 left-1/2 z-10 w-[min(40rem,calc(100vw-2rem))] -translate-x-1/2 rounded-box border border-frame bg-paper px-4 py-2 font-body text-[0.85rem] whitespace-pre-line text-ink shadow-panel"
      >
        {formatMessage(status)}
      </p>
    </main>
  );
}
