// 同梱の書体（GD 234 章）: 使う文字が入っているか、ファイルの数と大きさ、外から読まないこと
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { brotliDecompressSync } from "node:zlib";
import { FONT_FAMILY } from "../src/data/design.js";
import { THEME } from "../src/data/view.js";
import { numParts } from "../src/ui/num-text.js";
import { basicChars, charsIn } from "../scripts/font-chars.js";

const APP = new URL("../", import.meta.url);
const read = (/** @type {string} */ file) => readFileSync(new URL(file, APP), "utf8");
const css = read("base.css");
const FILES = [...css.matchAll(/url\("([^"]+)"\)/g)].map((m) => m[1]);
/** 元の書体にない絵文字と記号。これまでどおり端末の書体で出る */
const NOT_IN_SOURCE = new Set([..."⚙⚠✋✦🏅👤📖"]);

/** woff2 の表の名前（番号順の 63 個のうち、cmap は 0 番） */
const CMAP = 0, GLYF = 10, LOCA = 11, CUSTOM = 63;

/** woff2 に入っている文字 @param {Buffer} file @returns {Set<number>} */
function charsOf(file) {
  assert.equal(file.toString("latin1", 0, 4), "wOF2");
  let at = 48;
  const base128 = () => { let n = 0; for (;;) { const b = file[at++]; n = n * 128 + (b & 127); if (!(b & 128)) return n; } };
  let offset = 0, cmap = -1;
  for (let i = file.readUInt16BE(12); i > 0; i--) {
    const flags = file[at++], tag = flags & 63, version = flags >> 6;
    if (tag === CUSTOM) at += 4;
    const plain = base128();
    const changed = tag === GLYF || tag === LOCA ? version !== 3 : version !== 0;
    const length = changed ? base128() : plain;
    if (tag === CMAP) cmap = offset;
    offset += length;
  }
  const t = brotliDecompressSync(file.subarray(at, at + file.readUInt32BE(20))).subarray(cmap);
  /** @type {Set<number>} */
  const chars = new Set();
  for (let i = 0; i < t.readUInt16BE(2); i++) {
    const s = t.readUInt32BE(8 + i * 8);
    if (t.readUInt16BE(s) === 12) {
      for (let g = 0; g < t.readUInt32BE(s + 12); g++) for (let c = t.readUInt32BE(s + 16 + g * 12); c <= t.readUInt32BE(s + 20 + g * 12); c++) chars.add(c);
    } else if (t.readUInt16BE(s) === 4) {
      const n = t.readUInt16BE(s + 6) / 2;
      for (let g = 0; g < n; g++) {
        const end = t.readUInt16BE(s + 14 + g * 2), start = t.readUInt16BE(s + 16 + n * 2 + g * 2);
        const delta = t.readUInt16BE(s + 16 + n * 4 + g * 2), where = s + 16 + n * 6 + g * 2, range = t.readUInt16BE(where);
        for (let c = start; c <= end && c !== 0xffff; c++) if (range === 0 ? (c + delta) & 0xffff : t.readUInt16BE(where + range + (c - start) * 2)) chars.add(c);
      }
    }
  }
  return chars;
}

test("画面の書体は同梱の 2 つだけで、合わせて 1.3MB 以下。外部の URL は読まない", () => {
  assert.deepEqual(FILES, ["./fonts/game-text-medium.woff2", "./fonts/game-text-bold.woff2"]);
  for (const f of FILES) assert.ok(existsSync(new URL(f, APP)), f);
  assert.ok(FILES.reduce((n, f) => n + readFileSync(new URL(f, APP)).length, 0) <= 1.3 * 1024 * 1024);
  for (const f of ["index.html", ...readdirSync(APP).filter((x) => x.endsWith(".css"))]) assert.doesNotMatch(read(f), /(?:url\(|@import|<link|src=)[^>)\n]*(?:https?:)?\/\/[a-z]/i, f);
  assert.equal(css.match(/font-display: swap/g)?.length, 2, "届くまでも文字を出す");
});

test("画面は同梱の書体を先に、なければ今までの書体を使う", () => {
  assert.equal(THEME.font, FONT_FAMILY);
  const [first, ...rest] = FONT_FAMILY.split(", ");
  assert.ok(css.includes(`font-family: ${first};`));
  assert.equal(rest.at(-1), "monospace");
});

test("src/data の文言と名前の文字、かな・英数字・第 1 水準の漢字が、2 つの書体に入っている", () => {
  const needed = [...new Set([...charsIn("src/data"), ...charsIn("src/ui"), ...charsIn("src/core"), ...charsIn("src/input"), ...basicChars()])].filter((c) => !/[\u200b\u2060]/.test(c));
  assert.ok(needed.length > 3500, `調べた文字 ${needed.length}`);
  for (const f of FILES) {
    const chars = charsOf(readFileSync(new URL(f, APP)));
    assert.deepEqual(needed.filter((c) => !chars.has(c.codePointAt(0) ?? 0) && !NOT_IN_SOURCE.has(c)), [], `${f}: 足りない文字。docs/ASSETS.md の手順で作り直す`);
  }
});

test("数字の並んだ文は、項目名・数字・補正に分かれ、つなぐと元に戻る", () => {
  const text = "攻撃 47 (+15)　防御 8 (−2)　回避 27.5%（敵の運で下がる）";
  const parts = numParts(text);
  assert.equal(parts.map((p) => p.text).join(""), text);
  assert.deepEqual(parts.filter((p) => p.kind !== "label").map((p) => [p.text, p.kind]), [["47", "number"], ["(+15)", "up"], ["8", "number"], ["(−2)", "down"], ["27.5%", "number"]]);
});
