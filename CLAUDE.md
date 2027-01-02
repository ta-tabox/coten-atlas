# coten-atlas

コテンラジオの各シリーズを世界地図×時系列にマッピングし、どの場所・どの時代の話か、どのシリーズと近接するかを一望できる Web アプリ。
転職ポートフォリオ（coten-career と接続）として公開する。
ポートフォリオとして見せられる品質に届くまで作り、届いたかは人間が判定する。
恒久運用を前提にした造りにしない。

## git

このリポジトリは**ソフトウェアとして公開する**（粒度と文体の正は `.claude/rules/writing.md`）。

- **author は人間名義**
  Claude も `-c` を付けず素の `git commit` を使う
  リモートは committer だけ Claude 名義で、直さない（名義の置き場は `docs/HARNESS.md`「設定の置き場」）
- **`Co-authored-by: Claude <noreply@anthropic.com>` を付ける**（文言は `.claude/settings.json` の `attribution`）
- **prefix は変更の型**（`feat:` `fix:` `docs:` `refactor:` `chore:` `test:`、部位を添えるなら `feat(web):`）
  プロジェクト名は名乗らない
- **作業の PR の base は既定のブランチの `develop`**
  `develop` への push は検証環境へ、`main` への push は本番へ配信する
  `main` へ PR を出すのは `develop`・`hotfix/*`・配信フィードの同期のボットだけで、`.github/workflows/pr-head-branch.yml` が検査する
  hotfix も `develop` へ先に入れ、`develop` に未公開の変更があるときだけ、`main` から切った `hotfix/*` へ修正の commit を cherry-pick する
  ブランチ間の PR は merge commit でマージする（理由は `docs/adr/20261215-develop-main-branches.md`）
- **push・issue の起票・コメント・close は Claude が叩いてよい**（どれも追記か、reopen で戻る）
  Claude が投稿したコメントの編集も、編集履歴から戻せるので訊かずに行う
  PR の作成と本文・base の書き換えは、クラウドセッションでは push した後に Claude が訊かずに行う（戻せる。close で消え、本文は編集履歴が残る）
  マージは、人間がそう指示したときだけ
- **`git push` と `gh api` は、同じ呼び出しに書かない**
  `gh api` の宛先は変数を使わずに直書きし、本文はファイルに書いて `-F body=@<ファイル>` で渡す
- **PR の作成と本文の書き換えは、本文の禁止語の検査と同じ呼び出しで行う**
  claude.ai のプロジェクトから立てたクラウドセッションはリポジトリのフックを実行しないので、コマンドで検査を通す
  MCP のツールは検査を同じ呼び出しに含められないので、`gh api` を使う
  リポジトリのルートで `bash scripts/lint-vocabulary.sh --text <ファイル> && gh api <宛先> -F body=@<ファイル>` の形にする
- **claude.ai のプロジェクトから立てたクラウドセッションは、コミットの前に `bash scripts/setup.sh` を実行する**
  SessionStart フックが実行されず、コミット本文の禁止語を検査する `commit-msg` が無効のままになる
- **レビュースレッドを resolve する `gh api` の呼び出しには、`-X POST` を付ける**
- **issue を起こすときは、担当のラベルと成果物の種類のラベルを 1 つ以上ずつ付ける**
  担当は `claude`・`human` で、本文の 1 行目の「**担当**」と一致させ、両方が本体なら両方を付ける
  成果物の種類は `ui`・`lib`・`tooling`・`harness`・`design`・`documentation` で、`catalog/` の値だけを見直す issue は `history-review` で代える
  補助のラベル（`upstream`・`low-priority` など）は当たるときだけ足し、各ラベルの意味は `gh api repos/ta-tabox/coten-atlas/labels` の説明が持つ
  先に閉じる issue は本文の「前提」に書き、順序を待つだけの issue に `blocked` を付けない
  ラベルは起票の呼び出しで `-f 'labels[]=ui'` のように渡し、付け忘れた issue は `gh api repos/ta-tabox/coten-atlas/issues/<N>/labels -f 'labels[]=ui'` で足す
- **1 issue = 1 セッション = 1 PR**
  1 セッションに収まらない実装は、一つの issue で `pnpm check` が緑になる単位に、着手の前に割る
- **戻せない操作（force push・履歴の書き換え・ブランチやタグの削除）・`gh pr merge`・`gh release` は、その都度人間に諾否を訊く**
  マージは main への push が本番デプロイや migration を起こしうるので、戻る操作に入れない
  例外は `main` と `develop` 以外の名前付きブランチへの `--force-with-lease` で、スタック型 PR の積み直しのために Claude が訊かずに行う
- 機械の判定は `.claude/settings.json` の `permissions`（`gh repo delete`・`gh repo edit`・`gh secret`・`gh auth` は deny。`gh` を通らない MCP の GitHub ツールもツール名で同じ層に置く）と、コマンド全文を見る `.claude/hooks/guard-force-push.sh`・`guard-gh-api.sh` が持つ
  `gh api` の読み取り・コメント投稿・PR と issue の作成・PR 自体の書き換え・レビュースレッドの resolve だけを訊かずに通す形は雛形からの逸脱で、正はこの節
  各規則の仕組み上の理由は `docs/HARNESS.md`「権限の規則」が持つ

## 開発ハーネス（本文は `docs/HARNESS.md`）

`web/` で次のコマンドを回し、失敗したら、直して通るまで先へ進まない。

- **コミットの前**: `pnpm check:static`（型・lint・ユニットを担保する）
  画面の操作・配置・動きを変えたら、`pnpm build` の後に、変えた画面の spec も `pnpm e2e tests/e2e/<パス>.spec.ts` で回す
- **push の前**: `pnpm check`（ビルドとブラウザでの動きまで、すべての段を担保する）

issue を閉じてよいかを判定する入口は `pnpm check` の一本だけ。

## 文書の層（矛盾したら上位が勝つ）

`docs/VISION.md`（なぜ）> `docs/ARCHITECTURE.md`（現況。理由を持たない）
> `docs/HARNESS.md`（検証・実行環境）。
決定と経緯は `docs/adr/`——1決定1レコード・**追記のみ**・覆すときは supersede
（規約は同 `README.md`）。状態と作業単位は GitHub Issues。
着手の順序と残りの作業の一覧はリポジトリの外で人間が管理し、文書に書かない。

**申し送りの層は持たない**（理由は [ADR-20261230-order-outside-repository（作業の順序をリポジトリに置かない）](docs/adr/20261230-order-outside-repository.md)）。
続きは開いている issue の一覧から拾い、構造に関わる未決は `docs/ARCHITECTURE.md` §8 が引き取る。

## 規約の入口

- 規約は `.claude/rules/`
  `writing.md` は常時、残り（`coding.md`・`layers.md`・`design.md`・`languages/*.md`）は frontmatter の `paths` に当たるファイルを Read した時点で読み込まれる
- **コードを書く前に** skill `coding-standards`（判断の例）と `karpathy-guidelines`（過剰実装と巻き込み変更の抑制）と `ponytail`（書く前の判定）を開く
  実装・テスト追加・バグ修正・レビュー・リファクタのすべてが対象
- 隣接ファイルを読まずに新規ファイルを書くときは、先に `.claude/rules/coding.md` と該当言語の `languages/<lang>.md`（画面へ触るなら `design.md` も）を Read する
- 書き終えたら、PR の前に skill `review-checklist` の表を、変更した各コメント・名前・ファイルへ当てる
- `review-checklist` の後、PR を作る前に一度だけ skill `perspective-review` を回し、戻った指摘を確かめてから PR にする
  サブエージェント `perspective-reviewer`（`.claude/agents/`）が、自動レビューと同じ観点（style・design・security）の md（`perspective-review/perspectives/`）を、書いた本人と別の文脈で読む
  作業の PR は `main` へ出さないので、差分の範囲は skill `perspective-review` の既定の `origin/main...HEAD` でなく、PR の base を fetch した後の `origin/<PR の base>...HEAD` にする
  base が `develop` なら `origin/develop...HEAD` である
  PR を作った後の再レビューは、人間が頼んだときだけ回す
- 同梱した外部由来の skill（`karpathy-guidelines`・`ponytail`）の出所と上流との差は、各 skill の `SOURCE.md` が持つ
- `ponytail-review`・`ponytail-audit` は、差分や全体のレビューが要るときだけ呼ぶ

## 配布物の追随

次のファイルは共有の雛形からの写しである。

| 写し | 雛形との関係 |
|---|---|
| `.claude/rules/writing.md`・`coding.md`・`languages/*.md` | バイト一致 |
| `.claude/skills/coding-standards/`・`review-checklist/`・`review-comments/` | バイト一致 |
| `web/scripts/lint-comments.ts`・`web/tests/lint-comments.test.ts` | バイト一致 |
| `scripts/lint-vocabulary.sh`・`web/tests/lint-vocabulary.test.ts`・`.vocabulary/banned.tsv` | バイト一致 |
| `.githooks/` のフック | バイト一致 |
| `.claude/hooks/guard-*.sh`・`web/tests/guard-hooks.test.ts` | バイト一致 |
| `.claude/skills/perspective-review/`・`.claude/agents/perspective-reviewer.md`・`.github/review-prompts/actions.md` | バイト一致 |
| `.claude/rules/design.md`・`layers.md` | 骨格をこのリポジトリが埋める |
| `.claude/settings.json`・`.github/workflows/claude.yml`・`claude-code-review.yml` | このリポジトリの変更を持つ写し。前回取り込んだ雛形の版（`.github/template-version`）を基準にした三方向マージで追随する |

`.claude/rules/*.project.md` と `.vocabulary/allow` は写しでなく、このリポジトリの固有分である。
バイト一致の写しからの逸脱と追加はそこへ書き、バイト一致の写しの本文は書き換えない。
規約と skill の写しの差は、雛形の置き場を渡した `scripts/diff-coding-standards.sh` が報告する。

- **追随は、このリポジトリの開発を再開するときにまとめてやる**
  都度の追随は打ち切ってあるので、放っておけば雛形との差は開き続ける
  実装へ触れる最初のセッションが配布手順を通し直す
- **検査器は雛形のコピーでバイト一致を保つ**
  直すときは雛形の側を先に直して配り直す
  リポジトリの側で直すと、次の追随で黙って踏み潰される
