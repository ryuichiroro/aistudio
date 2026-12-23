import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildSite } from "../../../../scripts/pages.js";
import { AUTHOR, CODE_CREDITS, CREDITS_TEXT, FONT_CREDITS, VERSION } from "../src/data/credits.js";

const read = (/** @type {string} */ path) => readFileSync(new URL(path, import.meta.url), "utf8");
const packages = ["../../../../package.json", "../package.json"];

test("package.json と画面のバージョンが一致し、どちらも公開・再利用できない設定になっている", () => {
  for (const path of packages) {
    const pkg = JSON.parse(read(path));
    assert.equal(pkg.version, VERSION, path);
    assert.equal(pkg.license, "UNLICENSED", path);
    assert.equal(pkg.private, true, path);
  }
  assert.ok(CREDITS_TEXT.version.includes(VERSION) && CREDITS_TEXT.heading("").includes(VERSION));
});

test("制作者名が、クレジット画面・LICENSE・package.json で一致する", () => {
  assert.equal(AUTHOR, "りゅうとモンスター工房");
  assert.equal(CREDITS_TEXT.authorName, AUTHOR);
  assert.equal(CREDITS_TEXT.copyright, `Copyright (c) 2026 りゅう（${AUTHOR}）. All rights reserved.`);
  assert.equal(read("../../../../LICENSE").split(/\r?\n/)[0], CREDITS_TEXT.copyright);
  for (const path of packages) assert.equal(JSON.parse(read(path)).author, AUTHOR, path);
});

test("同梱フォントはすべてクレジットと LICENSE に載り、著作権表示がライセンス文書と同じ", () => {
  const bundled = readdirSync(new URL("../fonts/", import.meta.url)).filter((f) => /\.(woff2?|ttf|otf)$/.test(f)).sort();
  assert.deepEqual(FONT_CREDITS.flatMap((f) => f.files).sort(), bundled);
  const license = read("../../../../LICENSE"), css = read("../title.css") + read("../base.css");
  assert.ok(license.startsWith(CREDITS_TEXT.copyright));
  for (const font of FONT_CREDITS) {
    const text = read(`../fonts/${font.licenseFile}`);
    assert.ok(text.startsWith(font.copyright), font.name);
    assert.ok(text.includes(font.license), font.name);
    for (const file of font.files) assert.ok(css.includes(`./fonts/${file}`), file);
    for (const part of [font.name, font.copyright, font.license, font.licenseFile]) assert.ok(license.includes(part), `LICENSE: ${part}`);
  }
});

test("他者のプログラムは、クレジットと LICENSE とコードのコメントに同じ出典が載る", () => {
  const license = read("../../../../LICENSE");
  for (const code of CODE_CREDITS) {
    for (const part of [code.name, code.author, code.license, code.url, code.file]) assert.ok(license.includes(part), part);
    assert.ok(read(`../../../../${code.file}`).includes(code.url), code.file);
  }
});

test("公開用ビルドに LICENSE とフォントのライセンス文書が入る", async () => {
  const dir = mkdtempSync(join(tmpdir(), "credits-"));
  try {
    const site = await buildSite(join(dir, "site"));
    assert.ok(existsSync(join(site, "LICENSE")));
    for (const font of FONT_CREDITS) assert.ok(existsSync(join(site, "apps", "games", "roguelike", "fonts", font.licenseFile)), font.licenseFile);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
