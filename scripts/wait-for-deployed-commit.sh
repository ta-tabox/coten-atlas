#!/bin/bash
#
# 配信先のページが、指定した commit の成果物を返すようになるまで待つ。
#
# ブランチから配信する GitHub Pages は push の後に GitHub 側のビルドが終わるまで前の版を返すので、前の版へ到達テストを当てないために呼ぶ。
# 成果物の `deployed-commit.txt` に commit の SHA が書かれていることを前提にする（書くのは `.github/workflows/deploy.yml` の build ジョブ）。
#
# 使い方:
#   wait-for-deployed-commit.sh <ページの URL> <commit の SHA>
# 終了コードは、その commit が返れば 0、10 分待っても返らなければ 1、引数が足りなければ 2。

set -euo pipefail

PAGE_URL="${1:-}"
EXPECTED_SHA="${2:-}"
if [ -z "$PAGE_URL" ] || [ -z "$EXPECTED_SHA" ]; then
  echo "wait-for-deployed-commit.sh: ページの URL と commit の SHA を引数で渡す(例: wait-for-deployed-commit.sh https://ta-tabox.github.io/coten-atlas-staging/ \"\$GITHUB_SHA\")" >&2
  exit 2
fi

ATTEMPTS=60
INTERVAL_SECONDS=10

for _ in $(seq "$ATTEMPTS"); do
  # まだ配信されていない間は 404 が返るので、取得の失敗は待ち続ける。
  served_sha=$(curl -fsS "${PAGE_URL}deployed-commit.txt" 2> /dev/null || true)
  if [ "$served_sha" = "$EXPECTED_SHA" ]; then
    exit 0
  fi
  sleep "$INTERVAL_SECONDS"
done

echo "::error::$((ATTEMPTS * INTERVAL_SECONDS)) 秒待っても ${PAGE_URL} が commit $EXPECTED_SHA を返さなかった。配信先のリポジトリの Settings → Pages で gh-pages ブランチからの配信が有効かを確かめる"
exit 1
