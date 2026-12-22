// 仕様書の索引と文書のリンク（docs/ARCHITECTURE.md「文書の役割」）が切れていないかの検査。
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const APP = fileURLToPath(new URL("..", import.meta.url));
const ROOT = join(APP, "..", "..", "..");
const INDEX_MAX_LINES = 80;

const design = readFileSync(join(APP, "GAME-DESIGN.md"), "utf8");
const lines = design.split("\n");
const chapters = new Set(lines.flatMap((l) => /^#{2,4} (\d+(?:\.\d+)*)[.\s]/.exec(l)?.[1] ?? []));

/** 「4・35.4 章」のような並びから章の番号を取り出す @param {string} text */
const numbers = (text) => [...text.matchAll(/(\d+(?:\.\d+)*(?:・\d+(?:\.\d+)*)*) 章/g)].flatMap((m) => m[1].split("・"));

const start = lines.indexOf("## 今の仕様の索引");
const index = lines.slice(start, lines.findIndex((l) => l.startsWith("## 1. "))).join("\n").trimEnd().split("\n");
const rows = index.filter((l) => l.startsWith("| ") && !l.startsWith("| **") && !l.startsWith("| 項目")).map((l) => l.split("|").slice(1, -1).map((c) => c.trim()));

test("索引は 80 行以内で、どの行にも実在する章とコードの場所がある", () => {
  assert.ok(start > 0 && rows.length > 30, "索引が見つからない");
  assert.ok(index.length <= INDEX_MAX_LINES, `索引が ${index.length} 行ある`);
  for (const [name, , chapter, code] of rows) {
    const refs = numbers(chapter);
    assert.ok(refs.length > 0, `${name}: 章がない`);
    for (const n of refs) assert.ok(chapters.has(n), `${name}: ${n} 章がない`);
    const files = [...code.matchAll(/`([^`]+)`/g)].map((m) => m[1]);
    assert.ok(files.length > 0, `${name}: コードの場所がない`);
    for (const f of files) assert.ok(existsSync(join(APP, "src", f)), `${name}: src/${f} がない`);
  }
});

test("「古い仕様」の行は見出しのすぐ下にあり、実在する別の章を指す", () => {
  const notes = lines.flatMap((l, i) => (/^> (一部が)?古い仕様/.test(l) ? [i] : []));
  assert.ok(notes.length > 0);
  for (const i of notes) {
    const own = /^#{2,4} (\d+(?:\.\d+)*)/.exec(lines[i - 1])?.[1];
    assert.ok(own, `${i + 1} 行目: 見出しのすぐ下にない`);
    const refs = numbers(lines[i].slice(lines[i].indexOf("今は")));
    assert.ok(refs.length > 0, `${own} 章: 今の章が書かれていない`);
    for (const n of refs) assert.ok(chapters.has(n) && n !== own, `${own} 章: ${n} 章を指している`);
  }
});

test("文書のリンクが切れていない", () => {
  const docs = readdirSync(join(ROOT, "docs"), { recursive: true, encoding: "utf8" })
    .map((f) => f.replaceAll("\\", "/"))
    .filter((f) => f.endsWith(".md") && !f.startsWith("design-review/")) // Git の対象外
    .map((f) => join(ROOT, "docs", f));
  const files = [...docs, join(ROOT, "README.md"), join(ROOT, "CLAUDE.md"), join(APP, "GAME-DESIGN.md"), join(APP, "CLAUDE.md")];
  const broken = files.flatMap((file) => [...readFileSync(file, "utf8").matchAll(/\]\(([^)\s]+)\)/g)]
    .map((m) => m[1])
    .filter((to) => !/^([a-z]+:|#)/.test(to) && !existsSync(join(dirname(file), decodeURI(to.split("#")[0]))))
    .map((to) => `${file}: ${to}`));
  assert.deepEqual(broken, []);
});
