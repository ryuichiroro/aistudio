// 公開用に、アプリの部品を 1 つの JavaScript にまとめ、index.html の読み込み先を書き換える（scripts/pages.js から使う。LOAD1）。
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { build } from "esbuild";

/** 開発用の index.html が最初に読む部品 */
const ENTRY = "./src/main.js";
/** まとめたファイルの名前。古い index.html が残っている人に 404 を出さないよう、変えない */
export const BUNDLE_NAME = "game.js";

const IMPORT_MAP = /[ \t]*<!-- importmap:start -->[\s\S]*?<!-- importmap:end -->\r?\n?/g;
const STYLE_LINK = /<link\b[^>]*\brel="stylesheet"[^>]*>/g;

/**
 * 中身から作る短い印（?v= に付ける）。中身が同じなら同じ。
 * @param {string | Uint8Array} content
 * @returns {string} 16 進 10 文字
 */
export function versionMark(content) {
  return createHash("sha256").update(content).digest("hex").slice(0, 10);
}

/**
 * src/main.js から始まる部品（@kit/* も）を、1 つの ES Modules にまとめて縮める。解決できない import があれば失敗する。
 * @param {string} appDir アプリの絶対パス
 * @returns {Promise<{ code: string, map: string }>} JavaScript と、別ファイルにするソースマップ
 */
export async function bundleScripts(appDir) {
  const result = await build({
    absWorkingDir: appDir,
    entryPoints: [ENTRY],
    outfile: BUNDLE_NAME, // 書き出さずに受け取る。ソースマップの中の場所がアプリからの相対になる
    write: false,
    bundle: true,
    minify: true,
    format: "esm",
    platform: "browser",
    target: "esnext",
    dropLabels: ["DEV"], // 開発時だけの行（src/start.js の DEV:）は公開しない
    charset: "utf8",
    sourcemap: true,
    metafile: true,
    logLevel: "silent", // 失敗は例外で届く
  });
  const text = (/** @type {string} */ end) => result.outputFiles.find((f) => f.path.endsWith(end))?.text ?? "";
  const code = text(".js"), map = text(".js.map");
  if (!code || !map) throw new Error("pages: まとめた JavaScript を作れませんでした");
  const rest = Object.values(result.metafile.outputs).flatMap((o) => o.imports.map((i) => i.path));
  if (rest.length > 0) throw new Error(`pages: まとめられない import が残っています: ${rest.join(", ")}`);
  // 部品の隣のファイルを指す書き方は、まとめると場所がずれる
  if (code.includes("import.meta")) throw new Error("pages: import.meta を使う部品は、まとめると場所がずれるので公開できません");
  return { code, map };
}

/**
 * index.html の読み込み先を公開用に替え、import map を外す。書き換える所が見つからなければ例外。
 * @param {string} html 開発用の index.html
 * @param {{ script: string, style: (href: string) => string }} to script はまとめたファイルの読み込み先、style は CSS の href → 新しい href
 * @returns {string}
 */
export function rewriteIndex(html, { script, style }) {
  const maps = html.match(IMPORT_MAP)?.length ?? 0;
  if (maps !== 1) throw new Error(`pages: index.html の import map が 1 つではありません（${maps}）`);
  const entries = html.split(`"${ENTRY}"`).length - 1;
  if (entries !== 1) throw new Error(`pages: index.html で "${ENTRY}" を読む所が 1 つではありません（${entries}）`);
  if (!html.match(STYLE_LINK)) throw new Error("pages: index.html に CSS の link がありません");
  return html
    .replace(IMPORT_MAP, "")
    .replace(`"${ENTRY}"`, () => `"${script}"`)
    .replace(STYLE_LINK, (link) => {
      const href = /\bhref="([^"]+)"/.exec(link)?.[1];
      if (!href) throw new Error(`pages: CSS の link に href がありません: ${link}`);
      return link.replace(`href="${href}"`, () => `href="${style(href)}"`);
    });
}

/**
 * アプリの公開用の JavaScript・ソースマップ・index.html を outDir に書き出す（ほかのファイルは触らない）。
 * @param {string} appDir アプリの絶対パス
 * @param {string} outDir 書き出し先（あるフォルダ）の絶対パス
 */
export async function bundleApp(appDir, outDir) {
  const { code, map } = await bundleScripts(appDir);
  const html = rewriteIndex(readFileSync(join(appDir, "index.html"), "utf8"), {
    script: `./${BUNDLE_NAME}?v=${versionMark(code)}`,
    style: (href) => `${href}?v=${versionMark(readFileSync(join(appDir, href)))}`,
  });
  writeFileSync(join(outDir, BUNDLE_NAME), code);
  writeFileSync(join(outDir, `${BUNDLE_NAME}.map`), map);
  writeFileSync(join(outDir, "index.html"), html);
}
