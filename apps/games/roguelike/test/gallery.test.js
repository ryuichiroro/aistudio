import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { galleryHtml, gallerySections } from "../scripts/gallery-data.js";

const DIR = new URL("../monster-gallery/", import.meta.url);

test("公開用のモンスター素材一覧が、今の絵・名前・ID と同じ（違えば npm run gallery で作り直す）", () => {
  const html = readFileSync(new URL("index.html", DIR), "utf8").replaceAll("\r\n", "\n");
  const sections = gallerySections();
  const old = sections.filter((s) => !html.includes(`id="${s.id}" data-art="${s.art}"`)).map((s) => s.name);
  assert.deepEqual(old, [], "素材一覧が古い。npm run gallery で作り直す");
  assert.equal(galleryHtml(html, sections), html, "素材一覧が古い。npm run gallery で作り直す");
  for (const s of sections) {
    const png = readFileSync(new URL(`${s.id}.png`, DIR));
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [s.width, s.height], `${s.id}.png の大きさ`);
  }
});
