#!/bin/bash
#
# 静的出力のすべての HTML に、検索結果へ載せないことを検索エンジンへ伝える `noindex` の meta を入れる。
#
# 検証環境へ配信する成果物にだけ使う。
# 本番の成果物に使うと、本番が検索結果から消える。
#
# 使い方:
#   add-noindex.sh <静的出力のディレクトリ>
# 終了コードは、すべての HTML に入れば 0、HTML が無いか入らない HTML があれば 1、引数が足りなければ 2。

set -euo pipefail

SITE_DIR="${1:-}"
if [ -z "$SITE_DIR" ]; then
  echo "add-noindex.sh: 静的出力のディレクトリを引数で渡す(例: add-noindex.sh web/out)" >&2
  exit 2
fi

# 値を変えるときは scripts/check-indexable.sh の NOINDEX_PATTERN も変える。
NOINDEX_PATTERN='<meta name="robots"[^>]*noindex'

pages=$(find "$SITE_DIR" -name '*.html')
if [ -z "$pages" ]; then
  echo "::error::$SITE_DIR に HTML が 1 件も無い"
  exit 1
fi

while IFS= read -r page; do
  # Next.js は 404 のページに noindex を自分で入れるので、二重に入れない。
  if ! grep -qE "$NOINDEX_PATTERN" "$page"; then
    perl -0777 -pi -e 's{<head>}{<head><meta name="robots" content="noindex"/>}' "$page"
  fi

  if ! grep -qE "$NOINDEX_PATTERN" "$page"; then
    echo "::error::$page に <head> が無く、noindex を入れられなかった"
    exit 1
  fi
done <<< "$pages"

echo "HTML $(printf '%s\n' "$pages" | wc -l | tr -d ' ') 件に noindex がある"
