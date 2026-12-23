import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { buildSite } from "../../../../scripts/pages.js";
import { BUNDLE_NAME, bundleApp, rewriteIndex } from "../../../../scripts/lib/site-bundle.js";

const dir = mkdtempSync(join(tmpdir(), "pages-"));
const site = join(dir, "site"), app = join(site, "apps", "games", "roguelike");
/** @type {string[]} 公開するファイル（site からの相対、区切りは "/"） */
let files = [];
before(async () => {
  await buildSite(site);
  files = readdirSync(site, { recursive: true, encoding: "utf8" }).map((f) => f.replaceAll("\\", "/"));
});
after(() => rmSync(dir, { recursive: true, force: true }));

/** ?v= を外す @param {string} url */
const plain = (url) => url.replace(/\?.*$/, "");
/** index.html が読む JavaScript（link と import map は含まない） @param {string} html */
const scriptsOf = (html) => [...html.matchAll(/"(\.[^"]*\.js(?:\?[^"]*)?)"/g)].map((m) => m[1]);
/** @param {string} html */
const stylesOf = (html) => [...html.matchAll(/<link rel="stylesheet" href="([^"]+)">/g)].map((m) => m[1]);

test("公開用ビルドに、まとめる前の部品と開発用のものが入らず、ゲームと素材一覧と文書は入る", () => {
  const banned = /^(?:src|packages|test|scripts|docs|dist|node_modules|art-archive|fx-lab|fx-lab\.html|sprites\.html|package\.json|.*\.md)$/;
  for (const file of files) for (const part of file.split("/")) assert.doesNotMatch(part, banned, file);
  assert.deepEqual(files.filter((f) => f.endsWith(".js")), [`apps/games/roguelike/${BUNDLE_NAME}`]);
  for (const name of ["index.html", `${BUNDLE_NAME}.map`, "monster-gallery/index.html", "monster-gallery/beast.png", "fonts/OFL-DotGothic16.txt", "fonts/OFL-MPlusRounded1c.txt"]) {
    assert.ok(files.includes(`apps/games/roguelike/${name}`), name);
  }
  for (const name of ["index.html", "favicon.svg", "LICENSE"]) assert.ok(files.includes(name), name);
});

test("公開用ビルドの、どのファイルの読み込み先も実在する", () => {
  const html = readFileSync(join(app, "index.html"), "utf8");
  assert.equal(scriptsOf(html).length, 1);
  assert.doesNotMatch(html, /importmap|src\/main/);
  const source = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert.deepEqual(stylesOf(html).map(plain), stylesOf(source));
  for (const url of [...scriptsOf(html), ...stylesOf(html)]) {
    assert.match(url, /\?v=[0-9a-f]{10}$/);
    assert.ok(existsSync(join(app, plain(url))), url);
  }
  let checked = 0;
  for (const file of files.filter((f) => /\.(?:html|css)$/.test(f))) {
    for (const [, a, b] of readFileSync(join(site, file), "utf8").matchAll(/(?:href|src)="([^"#]+)"|url\("?([^")]+)"?\)/g)) {
      const url = a ?? b;
      if (/^(?:https?|data):/.test(url)) continue;
      assert.ok(existsSync(join(site, dirname(file), plain(url))), `${file} → ${url}`);
      if (url.includes("fonts/")) checked++;
    }
  }
  assert.ok(checked >= 2, `調べたフォント ${checked}`);
});

test("満腹度の指定（?satiety=）は開発時だけで、公開版には入らない", () => {
  assert.match(readFileSync(new URL("../src/start.js", import.meta.url), "utf8"), /params\.get\("satiety"\)/);
  assert.doesNotMatch(readFileSync(join(app, BUNDLE_NAME), "utf8"), /get\(["'`]satiety["'`]\)/);
});

test("まとめた JavaScript に、解決できていない import が残っていない", () => {
  const code = readFileSync(join(app, BUNDLE_NAME), "utf8");
  assert.doesNotMatch(code, /(?:\bfrom|\bimport)\s*\(?\s*["'`](?:@kit\/|\.{1,2}\/)/);
  assert.match(code, new RegExp(`//# sourceMappingURL=${BUNDLE_NAME.replace(".", "\\.")}\\.map\\s*$`));
  const { sources } = JSON.parse(readFileSync(join(app, `${BUNDLE_NAME}.map`), "utf8"));
  assert.ok(sources.includes("src/main.js"));
  for (const source of sources) assert.match(source, /^(?:src|\.\.\/\.\.\/\.\.\/packages)\//); // 作った人の PC の場所を載せない
});

/** 小さなアプリを作る @param {string} name @returns {string} */
function smallApp(name) {
  const from = join(dir, name);
  mkdirSync(join(from, "src"), { recursive: true });
  cpSync(new URL("../index.html", import.meta.url), join(from, "index.html"));
  for (const href of stylesOf(readFileSync(join(from, "index.html"), "utf8"))) writeFileSync(join(from, href), "p { margin: 0; }");
  writeFileSync(join(from, "src", "part.js"), "export const word = 'a';");
  writeFileSync(join(from, "src", "main.js"), "import { word } from './part.js'; console.log(word);");
  return from;
}

/** まとめて、読み込み先を返す @param {string} from */
async function urlsOf(from) {
  const out = join(dir, `${basename(from)}-out`);
  mkdirSync(out, { recursive: true });
  await bundleApp(from, out);
  const html = readFileSync(join(out, "index.html"), "utf8");
  return { script: scriptsOf(html)[0], styles: stylesOf(html) };
}

test("?v= の印は、中身が同じなら同じで、変えたファイルだけ変わる", async () => {
  const from = smallApp("mark");
  const first = await urlsOf(from);
  assert.deepEqual(await urlsOf(from), first);
  assert.deepEqual(await urlsOf(smallApp("mark-copy")), first);

  writeFileSync(join(from, "src", "part.js"), "export const word = 'b';");
  const second = await urlsOf(from);
  assert.notEqual(second.script, first.script);
  assert.equal(plain(second.script), plain(first.script));
  assert.deepEqual(second.styles, first.styles);

  writeFileSync(join(from, plain(first.styles[0])), "p { margin: 1px; }");
  const third = await urlsOf(from);
  assert.equal(third.script, second.script);
  assert.notEqual(third.styles[0], first.styles[0]);
  assert.deepEqual(third.styles.slice(1), first.styles.slice(1));
});

test("index.html の書き換える所や、読む部品がなければ、エラーで止まる", async () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const to = { script: "./x.js", style: (/** @type {string} */ href) => href };
  assert.throws(() => rewriteIndex(html.replace("importmap:start", ""), to), /import map/);
  assert.throws(() => rewriteIndex(html.replace("./src/main.js", "./src/other.js"), to), /main\.js/);
  assert.throws(() => rewriteIndex(html.replaceAll('rel="stylesheet" href', 'rel="x" href'), to), /CSS/);

  const broken = smallApp("broken");
  writeFileSync(join(broken, "src", "main.js"), "import './none.js';");
  await assert.rejects(urlsOf(broken), /none\.js/);
  writeFileSync(join(broken, "src", "main.js"), "console.log(new URL('./a.css', import.meta.url));");
  await assert.rejects(urlsOf(broken), /import\.meta/);
});

test("REL4 で消した試遊版のファイルが戻らず、コードにも名前が残っていない", () => {
  const root = new URL("../../../../", import.meta.url);
  const gone = /vinnagi-(?:trial|combat|terrain|rework)|trial-art|VINNAGI_TRIAL|vinnagiForm|boss-winragi/;
  for (const dir of ["apps/", "packages/", "scripts/"]) {
    const files = readdirSync(new URL(dir, root), { recursive: true, encoding: "utf8" })
      .map((f) => f.replaceAll("\\", "/")).filter((f) => /\.(?:js|html|css|json)$/.test(f) && !/(?:^|\/)(?:node_modules|test)\//.test(f));
    assert.ok(files.length > 0, dir);
    for (const file of files) {
      assert.doesNotMatch(file, gone);
      assert.doesNotMatch(readFileSync(new URL(dir + file, root), "utf8"), gone, dir + file);
    }
  }
});
