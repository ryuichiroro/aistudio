// 描き直した主人公（HERO3）: 原本を変えていないこと、正面が原本どおりなこと、枠で切れないこと、触っていない人が変わらないこと
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { DIRECTIONS } from "@kit/grid";
import { ART as SWORDSMAN } from "../art-archive/hero-remake/swordsman.js";
import { ART as TAMER } from "../art-archive/hero-remake/tamer.js";
import { ART as TRAVELER } from "../art-archive/hero-remake/traveler.js";
import { HERO_ARTS, HERO_CHOICES } from "../src/data/hero-look.js";
import { ITEMS } from "../src/data/items.js";
import { heroImage, heroPortrait } from "../src/ui/hero.js";

const bare = { weapon: null, armor: null, accessory: null };
const FRAMES = /** @type {const} */ ([["idle", 0], ["idle", 1], ["walk", 0], ["walk", 1], ["attack", 0]]);
const sha = (/** @type {string} */ text) => createHash("sha256").update(text).digest("hex");
/** 描き直した主人公と、その原本。描き直したら足す */
const REMADE = /** @type {const} */ ([["A", SWORDSMAN], ["B", TRAVELER], ["C", TAMER]]);
const WEAPONS = ITEMS.filter((it) => it.slot === "weapon").map((it) => it.id);

test("原本 3 人の絵は、受け取ったときから 1 文字も変わっていない", () => {
  const hash = (/** @type {{ palette: object, rows: readonly string[] }} */ { palette, rows }) => sha(JSON.stringify({ palette, rows }));
  assert.equal(hash(SWORDSMAN), "ed0bf8c1e54dc5b4f322cc30aa4b0c42684df57dbcdedce843ca118a35ca0b7d");
  assert.equal(hash(TRAVELER), "69d930a9ead4e7f84b588e7df31ea36c54d865a3bf6734d0f8b3aef8be043660");
  assert.equal(hash(TAMER), "a14104d3073b9488bd335f0a9ad42761c6e79a923c3a694a4c7b1d92090ded6a");
});

test("選択画面の絵と正面の待機は原本と同じで、色も原本のパレットだけを使う", () => {
  for (const [id, { palette, rows }] of REMADE) {
    const { sprite, shift } = HERO_ARTS.find((art) => art.id === id) ?? assert.fail(id);
    assert.deepEqual(sprite, { palette, rows }, id);
    assert.deepEqual(heroImage(bare, "s", "idle", 0, id).rows, rows.map((row) => (".".repeat(shift) + row).slice(0, 32)), id);
    for (const dir of DIRECTIONS) for (const [pose, index] of FRAMES) {
      assert.deepEqual(heroImage(bare, dir, pose, index, id).palette, palette, `${id} ${dir} ${pose}${index}`);
    }
  }
});

test("描き直した主人公は、どのコマでも髪や服が枠の端に触れず、後ろ向きに目を描かない", () => {
  for (const [id, original] of REMADE) for (const dir of DIRECTIONS) for (const [pose, index] of FRAMES) {
    const { rows } = heroImage(bare, dir, pose, index, id);
    const where = `${id} ${dir} ${pose}${index}`;
    // 正面の待機だけは原本のまま（旅人のリボンと魔物使いの耳は、原本でも 0 行目にある）
    const asOriginal = dir === "s" && pose === "idle" && index === 0 && /[^.]/.test(original.rows[0]);
    if (!asOriginal) assert.match(rows[0], /^\.+$/, where + " の上");
    assert.match(rows[31], /^\.+$/, where + " の下");
    for (const row of rows) assert.match(row, /^\..*\.$/, where + " の左右");
    if (dir.includes("n")) assert.ok(!rows.join("").includes("w"), where + " の目");
  }
});

test("描き直した主人公は、手の位置が手の色の上にあり、歩きの 2 コマと攻撃の絵が待機と違う", () => {
  for (const [id] of REMADE) for (const dir of DIRECTIONS) {
    const images = FRAMES.map(([pose, index]) => heroImage(bare, dir, pose, index, id));
    assert.equal(new Set(images.map(({ rows }) => rows.join(""))).size, FRAMES.length, `${id} ${dir}`);
    images.forEach(({ rows, anchors: { hand } }, i) => assert.match(rows[hand.y][hand.x], /[ft]/, `${id} ${dir} ${FRAMES[i]}`));
  }
});

test("魔物使いを足しても、剣士と旅人は全武器・全方向・全コマが変更前と同じ", () => {
  // 武器の絵や種類を変えたときもここが変わる。主人公の体が変わっていないと確かめてから書き直す
  for (const [id, expected] of /** @type {const} */ ([
    ["A", "74771952ff4e354ef2288addf408e8c9a7f643162d609629706d21dee79b57c7"],
    ["B", "c5cac8fd4024ccba4de1c3fd24f07cb208a6ee3997eacd7e3ebd5a2e9d56d4a1"],
  ])) {
    const hash = createHash("sha256");
    for (const weapon of [null, ...WEAPONS]) {
      const worn = { ...bare, weapon };
      hash.update(JSON.stringify(heroPortrait(worn, id)));
      for (const dir of /** @type {const} */ (["n", "ne", "e", "se", "s", "sw", "w", "nw"])) for (const [pose, index] of FRAMES) {
        const { rows, palette, anchors } = heroImage(worn, dir, pose, index, id);
        hash.update(JSON.stringify([rows, palette, anchors]));
      }
    }
    assert.equal(hash.digest("hex"), expected, id);
  }
});

test("魔物使いは、後ろ向きに頭巾の目を描かず、武器を持っても手の肌が武器のまわりに見える", () => {
  for (const dir of DIRECTIONS) for (const [pose, index] of FRAMES) {
    const where = `${dir} ${pose}${index}`;
    if (dir.includes("n")) assert.doesNotMatch(heroImage(bare, dir, pose, index, "C").rows.join(""), /e/, where);
    for (const weapon of WEAPONS) {
      const { rows, anchors: { hand } } = heroImage({ ...bare, weapon }, dir, pose, index, "C");
      const around = rows.slice(hand.y - 3, hand.y + 4).map((row) => row.slice(hand.x - 4, hand.x + 5)).join("");
      assert.ok((around.match(/[ft]/g) ?? []).length >= 2, `${where} ${weapon}`);
    }
  }
});

test("遊ぶ人が選べるのは A・B・C の 3 人で、src は保管庫を読み込まない", () => {
  assert.deepEqual(HERO_CHOICES.map(({ id }) => id), ["A", "B", "C"]);
  const src = new URL("../src/", import.meta.url);
  for (const file of readdirSync(src, { recursive: true, encoding: "utf8" })) {
    if (file.endsWith(".js")) assert.doesNotMatch(readFileSync(new URL(file.replaceAll("\\", "/"), src), "utf8"), /(?:from|import\()\s*["'][^"']*art-archive/, file);
  }
});
