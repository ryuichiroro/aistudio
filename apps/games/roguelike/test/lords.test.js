// ぬし専用モンスター（GD 91 章）: 住みかの決め方・警告・予告攻撃・報酬。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame, reduce } from "../src/core/reduce.js";
import { createRng } from "@kit/rng";
import { findPath } from "@kit/pathfinding";
import { canStep } from "../src/core/map.js";
import { distance, sizeOf } from "../src/core/body.js";
import { createMonster, monsterName, monsterStats } from "../src/core/monster.js";
import { dangerOf } from "../src/core/lords.js";
import { visibleEnemies, walkStop } from "../src/core/walk.js";
import { speciesById } from "../src/data/monsters.js";
import { itemById } from "../src/data/items.js";
import { MONSTER_SPRITES } from "../src/data/sprites/index.js";
import { LORD, LORDS, LORD_TEXT } from "../src/data/lords.js";
import { NUSHI_GEAR } from "../src/data/nushi-gear.js";
import { TILE } from "../src/data/dungeon.js";
import { monsterLook } from "../src/ui/nushi-look.js";
import { cellNames } from "../src/ui/cell-names.js";
import { emptyDex, updateDex } from "../src/core/dex.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */
/** @typedef {import("@kit/grid").Point} Point */

/** 住みかの中に立たせる。ほかの敵は消す @param {string} species @param {number} [level] @param {number} [seed] */
function duel(species, level = 12, seed = 3) {
  let s = /** @type {GameState} */ (createGame(seed, { startFloor: 3, startLevel: level, lord: species }));
  const m = s.monsters.find((x) => x.lair);
  assert.ok(m?.lair, species);
  const r = m.lair;
  const free = [];
  for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) if (s.map.tiles[y * s.map.width + x] === TILE.floor && distance(m, { x, y }) === 2) free.push({ x, y });
  s = { ...s, monsters: [m], items: [], levelChoice: null, player: { ...s.player, ...free[0] } };
  return s;
}
/** @param {GameState} s */
const lord = (s) => /** @type {import("../src/core/monster.js").Monster} */ (s.monsters.find((m) => m.lair));
/** @param {GameState} s @param {number} [hp] */
const rest = (s, hp = 9999) => reduce({ ...s, player: { ...s.player, hp } }, { type: "wait" });
/** @param {readonly Point[]} cells @param {Point} p */
const has = (cells, p) => cells.some((c) => c.x === p.x && c.y === p.y);

test("5 体とも、絵（32×32・攻撃のコマ）・専用の装備・必ず持つ特技がそろう", () => {
  assert.equal(LORDS.length, 5);
  assert.equal(new Set(LORDS.map((l) => l.style)).size, 5, "ギミックが重ならない");
  for (const l of LORDS) {
    assert.equal(MONSTER_SPRITES[l.species].frames[0].length, 32);
    assert.equal(MONSTER_SPRITES[l.species].attack?.length, 32);
    assert.equal(monsterLook({ species: l.species, nushi: true }).frames, MONSTER_SPRITES[l.species].frames, "通常のぬしの角や傷は付けない");
    assert.equal(itemById(l.gear).weight, 0);
  }
});

test("まれに住みつき、住みかを通らずに階段へ行ける。広い部屋に 4 マスで休んでいる。1・最後の階には出ない", () => {
  let found = 0;
  for (let seed = 1; seed <= 900; seed++) {
    const s = createGame(seed, { startFloor: 2 + (seed % 3) });
    const m = s.monsters.find((x) => x.lair);
    if (!m?.lair) continue;
    found++;
    const r = m.lair;
    const inside = (/** @type {Point} */ p) => p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h;
    const at = s.map.tiles.indexOf(TILE.stairs);
    const stairs = { x: at % s.map.width, y: Math.floor(at / s.map.width) };
    assert.ok(findPath(s.player, stairs, { canPass: (a, b) => canStep(s.map, a, b) && !inside(b) }), `seed ${seed}`);
    assert.ok(sizeOf(m) === 2 && m.still && inside(m));
    assert.ok(s.log.includes(LORD_TEXT.arrive));
  }
  assert.ok(found > 10 && found < 50, `${found}/900`);
  for (const floor of [1, 5]) for (let seed = 1; seed <= 20; seed++) assert.ok(!createGame(seed, { startFloor: floor }).monsters.some((m) => m.lair));
});

test("通常のレベルと装備では負ける強さ。Lv と装備をそろえると危険度が下がる", () => {
  for (const l of LORDS) {
    const weak = duel(l.species, 6);
    assert.equal(dangerOf(weak, lord(weak)).stars, 5, l.species);
    const strong = duel(l.species, 20); // 敵を 1.3 倍にした（GD 159 章）ので Lv 14 → 18、3 階からの HP を 1.2 倍にした（GD 280 章）ので 20
    strong.player.equipment = { weapon: "nushiclaw", armor: "nushirock", accessory: "nushicore" };
    strong.player.hp = 160;
    assert.ok(dangerOf(strong, lord(strong)).stars < 5, l.species);
  }
});

test("近づくと危険度の警告が 1 回出て、自動の移動が止まる", () => {
  const s = createGame(3, { startFloor: 3, startLevel: 6, lord: "bargrea" }); // 住みかの入口
  const next = reduce({ ...s, monsters: s.monsters.filter((m) => m.lair) }, { type: "wait" });
  const e = next.events.find((x) => x.kind === "danger");
  assert.ok(e && e.kind === "danger" && e.stars === 5);
  assert.ok(next.log.some((l) => l.includes("危険！") && l.includes("★★★★★")));
  assert.equal(walkStop({ ...next, player: { ...next.player, x: next.player.x + 1 } }, next, { goal: { x: 0, y: 0 } }), "enemy");
  assert.ok(visibleEnemies(next).length >= 0);
  assert.ok(!reduce(next, { type: "wait" }).events.some((x) => x.kind === "danger"));
});

test("名前は、対面の窓を読むまでログ・警告・マスの名前・図鑑のどれにも出ない。読んだあとの警告には出る（GD 225 章）", () => {
  for (const l of LORDS) {
    const { name } = speciesById(l.species);
    const start = createGame(3, { startFloor: 3, startLevel: 6, lord: l.species });
    const near = reduce({ ...start, monsters: start.monsters.filter((m) => m.lair) }, { type: "wait" });
    assert.ok(near.log.includes(LORD_TEXT.warn("何者か", dangerOf(near, lord(near)).stars)), l.species);
    const met = duel(l.species);
    const woke = rest(met); // 目覚めの台詞は、窓を読むより先に出る
    assert.ok(woke.log.some((t) => t === LORD_TEXT.line("何者か", l.line)));
    assert.ok(cellNames(woke, lord(woke)).includes("何者か"));
    for (const s of [start, near, woke]) assert.ok(!JSON.stringify([s.log, s.events]).includes(name), l.species);
    assert.equal(updateDex(emptyDex(), met, woke).species[l.species], undefined);
    const told = reduce(woke, { type: "nushiTold" });
    assert.equal(monsterName(lord(told)), name);
    assert.equal(updateDex(emptyDex(), woke, told).species[l.species].seen.nushi, 1);
    const again = reduce({ ...near, monsters: near.monsters.map((m) => ({ ...m, told: /** @type {const} */ ("met"), warned: false })) }, { type: "wait" });
    assert.ok(again.log.includes(LORD_TEXT.warn(name, dangerOf(again, lord(again)).stars)));
  }
});

test("入ると目覚め、予告したマスだけに当たる。どの型にもよけられるマスがある", () => {
  for (const l of LORDS) for (let seed = 3; seed < 9; seed++) {
    let s = rest(duel(l.species, 12, seed));
    assert.equal(lord(s).still, false, "目覚めた");
    for (let i = 0; i < 40; i++) {
      const before = s;
      s = rest(s);
      const m = lord(s);
      if (!before.monsters[0].omen && m.omen) {
        const cells = m.omen.cells;
        const dist = new Map([[`${s.player.x},${s.player.y}`, 0]]);
        const queue = [{ x: s.player.x, y: s.player.y }];
        let best = has(cells, s.player) ? Infinity : 0;
        for (const p of queue) {
          const d = /** @type {number} */ (dist.get(`${p.x},${p.y}`));
          for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
            const q = { x: p.x + dx, y: p.y + dy };
            if (dist.has(`${q.x},${q.y}`) || !canStep(s.map, p, q) || distance(m, q) === 0) continue;
            dist.set(`${q.x},${q.y}`, d + 1);
            if (!has(cells, q)) best = Math.min(best, d + 1);
            queue.push(q);
          }
        }
        assert.ok(best <= l.delay, `${l.species} seed ${seed}: ${best} 手（${l.delay} 手まで）`);
      }
      const blast = s.events.find((e) => e.kind === "blast");
      if (blast && blast.kind === "blast") assert.equal(s.events.some((e) => e.kind === "attack" && e.target === "player"), has(blast.cells, s.player), l.species);
    }
  }
});

test("だれもいなくなると休んで回復し、追ってこない", () => {
  let s = rest(duel("necrovas"));
  lord(s).hp = 10;
  const door = createGame(3, { startFloor: 3, startLevel: 12, lord: "necrovas" }).player;
  s = { ...s, player: { ...s.player, x: door.x, y: door.y } };
  for (let i = 0; i < 12; i++) s = rest(s);
  assert.ok(lord(s).still && lord(s).hp === monsterStats(lord(s)).hp);
});

test("倒すと専用の装備と系統のぬしの装備を落とし、必ず仲間になりたがる", () => {
  for (const l of LORDS) for (let seed = 3; seed < 7; seed++) {
    let s = duel(l.species, 12, seed);
    const m = lord(s);
    const side = { x: m.x - 1, y: m.y };
    Object.assign(s.player, side, { hp: 9999 });
    m.hp = 1;
    m.sleep = 99;
    for (let i = 0; i < 40 && s.monsters.length > 0; i++) s = reduce(s, { type: "attack", id: m.id });
    assert.equal(s.monsters.length, 0);
    const lineage = /** @type {keyof typeof NUSHI_GEAR} */ (speciesById(l.species).lineage);
    assert.deepEqual(s.items.map((i) => i.kind).sort(), [l.gear, NUSHI_GEAR[lineage].id].sort());
    assert.equal(s.offer?.species, l.species);
    while (s.levelChoice) s = reduce(s, { type: "choose", index: 0 });
    s = reduce(s, { type: "recruit", accept: true });
    assert.equal(s.allies[0]?.species, l.species);
    assert.equal(s.allies[0].nushi, true);
    assert.equal("lair" in s.allies[0], false);
  }
});

test("確率の設定: ほかの出来事の乱数は変えない", () => {
  const a = createGame(3, { startFloor: 3 });
  const b = createGame(3, { startFloor: 3, lord: "diazeal" });
  assert.equal(a.rngState, b.rngState);
  assert.ok(LORD.rate > 0 && LORD.rate < 0.1);
});

test("仲間は、予告攻撃の赤いマスから間に合うかぎり出てよける。5 体とも（GD 140 章）", () => {
  for (const l of LORDS) {
    let s = duel(l.species);
    for (let i = 0; i < 12 && !lord(s).omen; i++) s = rest(s);
    const cells = lord(s).omen?.cells ?? [];
    assert.ok(cells.length > 0, l.species);
    const near = (/** @type {Point} */ p) => [-1, 0, 1].flatMap((dy) => [-1, 0, 1].map((dx) => ({ x: p.x + dx, y: p.y + dy })));
    const open = (/** @type {Point} */ p) => s.map.tiles[p.y * s.map.width + p.x] === TILE.floor && distance(lord(s), p) > 0 && distance(s.player, p) > 0;
    let tried = 0;
    for (const at of cells.filter(open)) {
      if (!near(at).some((p) => open(p) && !has(cells, p) && canStep(s.map, at, p))) continue; // 1 歩で出られるマスから
      tried++;
      const ally = { ...createMonster(createRng(1), { id: 900, species: "mokori", level: 9, ...at }), hp: 999, exp: 0, regen: 0, hidden: 0, equipment: { weapon: null, armor: null, accessory: null }, useSkills: true, tactic: "follow" };
      let t = { ...s, allies: [/** @type {import("../src/core/monster.js").Ally} */ (ally)] };
      for (let i = 0; i < l.delay; i++) {
        assert.ok(lord(t).omen, "まだ打たない");
        t = rest(t);
        assert.ok(!has(cells, t.allies[0]), `${l.species} ${at.x},${at.y} → ${t.allies[0].x},${t.allies[0].y}`);
      }
    }
    assert.ok(tried > 0, l.species);
  }
});
