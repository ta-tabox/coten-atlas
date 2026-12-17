#!/bin/bash
#
# 配信されたページを一度取得し、HTML の src・href 属性に書かれた `/` で始まるパスへ到達できるかだけを検証する。
#
# ブラウザは立てず、画面が動くかは見ない（配信物の自足は pnpm check のスモークが見る）。
#
# 使い方:
#   check-reachability.sh <ページの URL>

set -euo pipefail

PAGE_URL="${1:-}"
if [ -z "$PAGE_URL" ]; then
  echo "check-reachability.sh: 検証するページの URL を引数で渡す(例: check-reachability.sh https://ta-tabox.github.io/coten-atlas/)" >&2
  exit 2
fi

# 配信の直後は CDN が古い版を返しうるので、ページの取得は再試行する。
# 伝播の途中では 404 が返るため --retry-all-errors を足す（既定の --retry は 5xx と接続の失敗にしか反応しない）。
if ! html=$(curl -fsS --retry 5 --retry-delay 5 --retry-all-errors "$PAGE_URL"); then
  echo "::error::$PAGE_URL を開けなかった"
  exit 1
fi

origin=$(printf '%s' "$PAGE_URL" | cut -d/ -f1-3)

# 到達を確かめるパスは、取得した HTML の src・href 属性から集める。
# 接頭辞をこのスクリプトへ書くと、検証する接頭辞と配信する接頭辞の出所が二つになり、その食い違いを検出するという目的が消える。
# `"/` で始まる値だけを集めるので、外部のオリジンを指す URL は入らない。
# パスが 0 件のとき grep は 1 を返し、pipefail と set -e がこの代入でスクリプトを終了させるので、`|| true` で終了コードを 0 にして下の検証へ渡す。
# 渡さないと、下の if へ到達しないまま失敗し、0 件だったのか grep が壊れたのかがログに残らない。
paths=$(printf '%s' "$html" | grep -oE '(src|href)="/[^"]*"' | sed 's/^[^"]*"//; s/"$//' | sort -u || true)

# パスの抽出が壊れると 0 件になり、何も検証しないまま成功するので、0 件は失敗させる。
if [ -z "$paths" ]; then
  echo "::error::$PAGE_URL の HTML から src・href のパスを 1 件も抽出できなかった。抽出の grep が壊れている疑い。"
  exit 1
fi

# 4xx は到達テストが検出したいものなので、パスの取得には --retry-all-errors を足さない。
# 足すと、到達できないパスの数だけ再試行を待ってから失敗する。
unreachable=""
while IFS= read -r path; do
  if ! curl -fsS --retry 3 -o /dev/null "${origin}${path}"; then
    unreachable="${unreachable}${path} "
  fi
done <<< "$paths"

if [ -n "$unreachable" ]; then
  echo "::error::配信物へ到達できていない: $unreachable"
  exit 1
fi

echo "src・href のパス $(printf '%s\n' "$paths" | wc -l | tr -d ' ') 件へ到達できた"
