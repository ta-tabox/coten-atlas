/**
 * 公開先のパスの接頭辞（`BASE_PATH`）を、ビルドの環境変数 `NEXT_PUBLIC_BASE_PATH` から決めて置く。
 *
 * GitHub Pages はリポジトリ名を挟んだ場所へ配信するので、ルート直下を前提に組み立てた URL は公開後に 404 になる。
 * Next の `basePath` と、クライアントが自分で組み立てる URL の両方がここを見る。
 * 片方だけを直すと、手元では通って本番だけ落ちる。
 * 環境変数を設定するのは検証環境へ配信するビルドだけで、本番と手元は既定値の `/coten-atlas` になる。
 *
 * next.config.ts はここを相対パスで読む。
 * Next はビルドの前に config を読むので、tsconfig の `@/` はまだ解決されない。
 */

/** 環境変数が未設定か空のときの接頭辞で、本番の配信先のリポジトリ名に当たる。 */
const DEFAULT_BASE_PATH = "/coten-atlas";

/**
 * 環境変数の値（`value`）から公開先のパスの接頭辞を返す。
 *
 * 値が未設定か空なら `DEFAULT_BASE_PATH` を返し、`/` で始まる一段のリポジトリ名の形でなければ throw する。
 * 末尾の `/` や二段のパスを通すと、URL を組み立てる側で `//` や配信先の外を指す URL ができる。
 */
export function readBasePath(value: string | undefined): string {
  if (value === undefined || value === "") {
    return DEFAULT_BASE_PATH;
  }

  if (!/^\/[a-z0-9-]+$/.test(value)) {
    throw new Error(
      `NEXT_PUBLIC_BASE_PATH が "${value}" で、"/coten-atlas" のような / で始まる一段のリポジトリ名の形でない。`,
    );
  }

  return value;
}

/**
 * ビルドで決まった公開先のパスの接頭辞。
 *
 * Next がクライアントのバンドルへ値を埋め込むのは `process.env.NEXT_PUBLIC_*` と書いた式だけなので、`process.env` ごと関数へ渡さない。
 */
export const BASE_PATH = readBasePath(process.env.NEXT_PUBLIC_BASE_PATH);
