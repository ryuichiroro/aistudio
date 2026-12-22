import { test } from "node:test";
import assert from "node:assert/strict";
import { allyFromOffer } from "../src/core/allies.js";
import { sizeOf } from "../src/core/body.js";
import { dexSections } from "../src/core/dex.js";
import { rankOf } from "../src/core/stats.js";
import { bossAllyId } from "../src/data/boss-allies.js";
import { TITLE_DIRECTIONS, TITLE_WALK } from "../src/data/title.js";
import { titleMenuChoice } from "../src/ui/title-screen.js";
import { nextTitleParty, titleCompanion, titleFrame } from "../src/ui/title-walk.js";
import { chooseTitleRoute, titlePathGap, titlePosition, titleRouteCandidates } from "../src/ui/title-paths.js";

const species = dexSections().flatMap((section) => section.species);

test("隊列は図鑑の解放済み掲載種から重複なく3体を選び、種・個体はシードで再現できる", () => {
  const allowed = new Set(species.filter(s => !s.bossUnlock).map(s => s.id));
  const sampled = new Set();
  let shiny = 0, ss = 0;
  for (let seed = 0; seed < 500; seed++) {
    const party = nextTitleParty(seed);
    assert.deepEqual(nextTitleParty(seed), party);
    const { members } = party;
    assert.equal(members.length, 3);
    assert.equal(new Set(members.map(m => m.species)).size, 3);
    for (const m of members) {
      assert.ok(allowed.has(m.species));
      sampled.add(m.species);
      if (m.shiny) shiny++;
      if (rankOf(m.ivs) === "SS") ss++;
    }
  }
  assert.equal(sampled.size, allowed.size);
  assert.ok(shiny > 0 && shiny < 150);
  assert.ok(ss > 0 && ss < shiny);
});

test("次は別の向きで歩き、ほかの人と同じモンスターは連れてこない", () => {
  const directions = new Set();
  /** @type {import("../src/ui/title-paths.js").TitleDirection | undefined} */
  let previous;
  let seed = 12, taken = /** @type {string[]} */ ([]);
  for (let i = 0; i < 60; i++) {
    const party = nextTitleParty(seed, taken);
    assert.ok(party.members.every(m => !taken.includes(m.species)));
    const { route, seed: next } = chooseTitleRoute(titleRouteCandidates({ width: 1280, height: 800 }, 40, party.seed), party.seed, 40, { previous });
    assert.ok(route);
    assert.notEqual(route.direction, previous);
    directions.add(route.direction);
    previous = route.direction;
    taken = [...taken, ...party.members.map(m => m.species)].slice(-12);
    seed = next;
  }
  assert.deepEqual(directions, new Set(TITLE_DIRECTIONS));
});

test("大きいモンスターも本編の仲間と同じ種族とサイズで表示される", () => {
  const boss = species.find(s => s.boss);
  const midboss = species.find(s => s.unique && !s.boss);
  assert.ok(boss && midboss);
  const ivs = nextTitleParty(12).members[0].ivs;
  for (const s of [boss, midboss]) {
    const offer = { species: s.boss ? bossAllyId(s.id) : s.id, ivs, x: 0, y: 0, level: 1, shiny: false, skills: [] };
    const ally = allyFromOffer({ nextId: 1 }, offer);
    const title = titleCompanion({ species: s.id, ivs, shiny: false }, 1);
    assert.equal(title.species, ally.species);
    assert.equal(sizeOf(title), sizeOf(ally));
    assert.equal(sizeOf(title), 1);
  }
});

test("続きがなければカーソルは続きからを上下とも飛ばし、決定もできない", () => {
  assert.equal(titleMenuChoice(0, 1, false), 2);
  assert.equal(titleMenuChoice(2, -1, false), 0);
  assert.equal(titleMenuChoice(1, 0, false), null);
  assert.equal(titleMenuChoice(0, 1, true), 1);
  assert.equal(titleMenuChoice(2, -1, true), 1);
  assert.equal(titleMenuChoice(1, 0, true), 1);
  assert.equal(titleMenuChoice(0, -1, false), 8);
  assert.equal(titleMenuChoice(8, 1, false), 0);
});

test("演出OFFでは全員が静止する。軽量では歩きながら光が一定", () => {
  const candidates = titleRouteCandidates({ width: 360, height: 250 }, 48, 1);
  for (const direction of TITLE_DIRECTIONS) {
    const route = candidates.find(route => route.direction === direction);
    assert.ok(route);
    const start = titleFrame(0, route.duration, "off");
    const later = titleFrame(route.duration * 3, route.duration, "off");
    assert.deepEqual(later, start);
    assert.equal(start.moving, false);
    const feet = [0, 1, 2, 3].map(i => titlePosition(route, start.progress, i, start.moving));
    assert.ok(feet.every(p => p.x > 0 && p.x < 360 && p.y > 0 && p.y < 250));
    assert.equal(new Set(feet.map(p => `${p.x},${p.y}`)).size, 4);
    const first = titleFrame(0, route.duration, "light");
    const second = titleFrame(450, route.duration, "light");
    assert.ok(second.progress > first.progress);
    assert.equal(first.torch, second.torch);
  }
});

test("歩いている人の道と離れた道があれば、それを選ぶ", () => {
  const cell = 40;
  for (let seed = 0; seed < 100; seed++) {
    const candidates = titleRouteCandidates({ width: 1280, height: 800 }, cell, seed);
    const first = chooseTitleRoute(candidates, seed, cell).route;
    assert.ok(first);
    const second = chooseTitleRoute(candidates, seed + 1, cell, { others: [first.visible] }).route;
    assert.ok(second);
    if (candidates.some(route => titlePathGap(route.visible, first.visible) >= 2 * cell)) {
      assert.ok(titlePathGap(first.visible, second.visible) >= 2 * cell);
    }
  }
});

test("リサイズや拡大率で画面の実寸が変わっても、全員の出現・退場位置は画面外になる", () => {
  const sizes = [
    { width: 1280, height: 800, cell: 40 },
    { width: 1023.5, height: 639.25, cell: 32 },
    { width: 390, height: 844, cell: 56 },
  ];
  for (const { width, height, cell } of sizes) {
    const candidates = titleRouteCandidates({ width, height }, cell, 1);
    assert.deepEqual(new Set(candidates.map(route => route.direction)), new Set(TITLE_DIRECTIONS));
    const whollyOutside = (/** @type {{x: number, y: number}} */ p, /** @type {number} */ pad) =>
      p.x <= -pad || p.x >= width + pad || p.y <= -pad || p.y >= height + pad;
    for (const route of candidates) {
      assert.ok(whollyOutside(titlePosition(route, 0, 0), cell * TITLE_WALK.followers * TITLE_WALK.gap));
      for (let i = 0; i <= TITLE_WALK.followers; i++) {
        assert.ok(whollyOutside(titlePosition(route, 0, i), cell));
        assert.ok(whollyOutside(titlePosition(route, 1, i), cell));
        if (i > 0) assert.notDeepEqual(titlePosition(route, 0, i), titlePosition(route, 0, i - 1));
      }
    }
  }
});

test("道は毎回変わり、PCでもスマホ縦でも画面の上から下まで使う", () => {
  for (const { width, height, cell } of [{ width: 1920, height: 953, cell: 96 }, { width: 1280, height: 800, cell: 80 }, { width: 360, height: 640, cell: 24 }]) {
    const used = new Set(), rows = new Set();
    let seed = 3;
    for (let i = 0; i < 60; i++) {
      const next = chooseTitleRoute(titleRouteCandidates({ width, height }, cell, seed), seed, cell);
      assert.ok(next.route);
      used.add(JSON.stringify(next.route.visible));
      for (const { a } of next.route.visible) rows.add(Math.min(3, Math.floor(a.y / height * 4)));
      seed = next.seed;
    }
    assert.ok(used.size >= 55, String(used.size));
    assert.equal(rows.size, 4);
  }
});
