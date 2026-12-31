#!/bin/bash
#
# 静的出力の HTML に、検索結果から外す `noindex` の meta が無いことを検証する。
#
# 本番へ配信する成果物に使う。
# 404 のページには Next.js が noindex を入れ、検索結果に載せる必要も無いので、検証から外す。
#
# 使い方:
#   check-indexable.sh <静的出力のディレクトリ>
# 終了コードは、noindex のあるページが無ければ 0、1 件でもあれば 1、検証する HTML が無いときも 1、引数が足りなければ 2。

set -euo pipefail

SITE_DIR="${1:-}"
if [ -z "$SITE_DIR" ]; then
  echo "check-indexable.sh: 静的出力のディレクトリを引数で渡す(例: check-indexable.sh web/out)" >&2
  exit 2
fi

# 末尾の / を残すと find が返すパスと下の除外のパスが食い違い、404 のページが検証に入る。
SITE_DIR="${SITE_DIR%/}"

pages=$(find "$SITE_DIR" -name '*.html' \
  ! -path "$SITE_DIR/404.html" \
  ! -path "$SITE_DIR/404/*" \
  ! -path "$SITE_DIR/_not-found/*")
if [ -z "$pages" ]; then
  echo "::error::$SITE_DIR に検証する HTML が 1 件も無い"
  exit 1
fi

# 値は scripts/add-noindex.sh の NOINDEX_PATTERN と同じにする。
# 食い違うと、入れた noindex を本番の検証が見つけられない。
NOINDEX_PATTERN='<meta name="robots"[^>]*noindex'

noindex_pages=""
while IFS= read -r page; do
  if grep -qE "$NOINDEX_PATTERN" "$page"; then
    noindex_pages="${noindex_pages}${page} "
  fi
done <<< "$pages"

if [ -n "$noindex_pages" ]; then
  echo "::error::noindex のあるページを本番へ配信すると検索結果から消える: $noindex_pages"
  exit 1
fi

echo "HTML $(printf '%s\n' "$pages" | wc -l | tr -d ' ') 件に noindex が無い"
