import { test } from "node:test";
import assert from "node:assert/strict";
import { allyFromOffer } from "../src/core/allies.js";
import { sizeOf } from "../src/core/body.js";
import { dexSections } from "../src/core/dex.js";
import { rankOf } from "../src/core/stats.js";
import { bossAllyId } from "../src/data/boss-allies.js";
import { TITLE_DIRECTIONS, TITLE_WALK } from "../src/data/title.js";
import { titleMenuChoice } from "../src/ui/title-screen.js";
import { nextTitleParties, titleCompanion, titleFrame } from "../src/ui/title-walk.js";
import { chooseTitleRoutes, titlePathGap, titlePosition, titleRouteCandidates, titleWalkBand } from "../src/ui/title-paths.js";

const species = dexSections().flatMap((section) => section.species);

test("隊列は図鑑の全掲載種から重複なく3体を選び、種・個体はシードで再現できる", () => {
  const allowed = new Set(species.map(s => s.id));
  const sampled = new Set();
  let shiny = 0, ss = 0;
  for (let seed = 0; seed < 500; seed++) {
    const party = nextTitleParties(seed);
    assert.deepEqual(nextTitleParties(seed), party);
    const [members] = party.groups;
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

test("次の組は別の向き、別のモンスターで歩いてくる", () => {
  let party = nextTitleParties(12);
  const candidates = titleRouteCandidates({ width: 1280, height: 800, downX: 760 }, { top: 545, height: 203 }, 40);
  let plan = chooseTitleRoutes(candidates, party.seed, 40, false, []);
  const directions = new Set();
  for (let i = 0; i < 30; i++) {
    const next = nextTitleParties(plan.seed, party);
    const previous = plan.routes.map(route => route.direction);
    plan = chooseTitleRoutes(candidates, next.seed, 40, false, previous);
    assert.equal(plan.routes.length, 2);
    for (const [group, route] of plan.routes.entries()) {
      assert.notEqual(route.direction, previous[group]);
      directions.add(route.direction);
    }
    assert.ok(next.groups.flat().every(m => !party.groups.flat().some(old => m.species === old.species)));
    party = next;
  }
  assert.deepEqual(directions, new Set(TITLE_DIRECTIONS));
});

test("同時に歩く2組の6体は互いに重複しない", () => {
  for (let seed = 0; seed < 100; seed++) {
    const { groups } = nextTitleParties(seed);
    assert.deepEqual(groups.map(members => members.length), [3, 3]);
    assert.equal(new Set(groups.flat().map(m => m.species)).size, 6);
  }
});

test("大きいモンスターも本編の仲間と同じ種族とサイズで表示される", () => {
  const boss = species.find(s => s.boss);
  const midboss = species.find(s => s.unique && !s.boss);
  assert.ok(boss && midboss);
  const ivs = nextTitleParties(12).groups[0][0].ivs;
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
  assert.equal(titleMenuChoice(0, -1, false), 7);
  assert.equal(titleMenuChoice(7, 1, false), 0);
});

test("演出OFFでは全員が静止する。軽量では歩きながら光が一定", () => {
  const candidates = titleRouteCandidates({ width: 360, height: 250 }, { top: 0, height: 250 }, 48);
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

test("PCとスマホ縦の歩く道は、ゲーム名とメニューの範囲に入らない", () => {
  const viewports = [
    { width: 1280, height: 720, brandBottom: 165, menu: { top: 42, bottom: 456 }, lane: { top: 360, bottom: 675 } },
    { width: 390, height: 844, brandBottom: 98, menu: { top: 537, bottom: 810 }, lane: { top: 90, bottom: 545 } },
  ];
  for (const { width, height, brandBottom, menu, lane } of viewports) {
    const band = titleWalkBand(height, brandBottom, menu, lane);
    const bottom = band.top + band.height;
    assert.ok(band.height > 0 && band.top >= brandBottom);
    assert.ok(bottom <= menu.top || band.top >= menu.bottom);
    for (const route of titleRouteCandidates({ width, height }, band, 40)) {
      assert.ok(route.visible.every(({ a, b }) => a.y >= band.top && b.y <= bottom));
    }
  }
});

test("2本の道は、どちらもゲーム名とメニューの範囲に入らない", () => {
  const viewports = [
    { width: 1280, height: 800, brandBottom: 190, menu: { top: 41, bottom: 533 }, lane: { top: 520, bottom: 742 } },
    { width: 620, height: 960, brandBottom: 99, menu: { top: 665, bottom: 927 }, lane: { top: 92, bottom: 682 } },
  ];
  for (const { width, height, brandBottom, menu, lane } of viewports) {
    const band = titleWalkBand(height, brandBottom, menu, lane);
    const candidates = titleRouteCandidates({ width, height }, band, 40);
    for (let seed = 0; seed < 20; seed++) {
      const { routes } = chooseTitleRoutes(candidates, seed, 40, false, []);
      assert.equal(routes.length, 2);
      for (const route of routes) {
        for (const { a, b } of route.visible) {
          const top = Math.min(a.y, b.y), bottom = Math.max(a.y, b.y);
          assert.ok(top >= brandBottom && (bottom <= menu.top || top >= menu.bottom));
        }
      }
    }
  }
});

test("2組の道は交差せず、間隔はキャラ2体分以上になる", () => {
  const cell = 40;
  for (const downX of [760, undefined]) {
    const candidates = titleRouteCandidates({ width: 1280, height: 800, downX }, { top: 545, height: 203 }, cell);
    if (downX !== undefined) {
      const horizontal = candidates.find(route => route.direction === "e");
      const vertical = candidates.find(route => route.direction === "s");
      assert.ok(horizontal && vertical);
      assert.equal(titlePathGap(horizontal.visible, vertical.visible), 0);
    }
    for (let seed = 0; seed < 100; seed++) {
      const { routes } = chooseTitleRoutes(candidates, seed, cell, false, []);
      assert.equal(routes.length, 2);
      assert.notEqual(routes[0].direction, routes[1].direction);
      assert.notEqual(routes[0].delay, routes[1].delay);
      assert.ok(titlePathGap(routes[0].visible, routes[1].visible) >= 2 * cell);
    }
  }
});

test("リサイズや拡大率で画面の実寸が変わっても、全員の出現・退場位置は画面外になる", () => {
  const sizes = [
    { width: 1280, height: 800, downX: 760, top: 545, bandHeight: 203, cell: 40 },
    { width: 1023.5, height: 639.25, downX: 608, top: 410, bandHeight: 181, cell: 32 },
    { width: 390, height: 844, top: 95, bandHeight: 422, cell: 56 },
  ];
  for (const { width, height, downX, top, bandHeight, cell } of sizes) {
    const candidates = titleRouteCandidates({ width, height, downX }, { top, height: bandHeight }, cell);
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
