import { test } from "node:test";
import assert from "node:assert/strict";
import { reduce } from "../src/core/reduce.js";
import { createFx } from "../src/ui/fx.js";
import { eventTimes } from "../src/ui/fx-timing.js";
import { FX } from "../src/data/fx.js";
import { BLOOD_COLORS, SKILL_ELEMENTS, SKILL_FX } from "../src/data/skill-fx.js";
import { LINEAGES } from "../src/data/lineages.js";
import { SKILLS } from "../src/data/skills.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */

const hall = (/** @type {string} */ row) => {
  const s = fromAscii(["#".repeat(row.length), row, "#".repeat(row.length)], { rooms: [{ x: 1, y: 1, w: row.length - 2, h: 1 }] });
  for (const m of s.monsters) m.sleep = 99;
  return s;
};
/** 全部の演出を時刻つきで集める @param {GameState} next @param {GameState} [prev] @param {boolean} [reduced] */
const effects = (next, prev, reduced = false) => {
  const fx = createFx({ reduced: () => reduced });
  fx.play(next, 0, 1, prev);
  /** @type {Map<import("../src/ui/fx.js").Overlay, number>} */
  const first = new Map();
  for (let t = 0; t < 2500; t += 5) for (const o of fx.frame(t).overlays) if (!first.has(o.effect)) first.set(o.effect, t);
  return [...first].map(([e, at]) => ({ e, at }));
};

test("全部のスキルに属性があり、全部の系統に血の色がある。知らないスキルの行はない", () => {
  for (const s of SKILLS) assert.ok(SKILL_ELEMENTS[s.id], s.id);
  for (const id of Object.keys(SKILL_ELEMENTS)) assert.ok(SKILLS.some((s) => s.id === id), id);
  for (const l of LINEAGES) assert.ok(/** @type {Record<string, string>} */ (BLOOD_COLORS)[l.id], l.id);
});

test("投げたアイテムは飛んで、着いてから当たる。遠いほど遅い。外れても飛ぶ", () => {
  const s = hall("#@...m.......#");
  s.inventory = ["pebble"];
  const after = reduce(s, { type: "use", index: 0, dir: "e" });
  const shot = after.events.find((e) => e.kind === "throw");
  assert.ok(shot && shot.kind === "throw" && shot.to.x === 5);
  const list = effects(after, s);
  const at = (/** @type {string} */ kind) => list.find((x) => x.e.kind === kind)?.at ?? -1;
  assert.ok(at("shot") >= 0 && at("strike") >= at("shot") + 4 * SKILL_FX.shot.perCell);
  assert.equal(list.find((x) => x.e.kind === "blood")?.e.kind, "blood");
  s.monsters = [];
  const miss = reduce(s, { type: "use", index: 0, dir: "e" }).events.find((e) => e.kind === "throw");
  assert.ok(miss && miss.kind === "throw" && miss.to.x === 11, "range の先か壁の手前に落ちる");
});

test("貫き矢は手前の敵から順に当たる", () => {
  const s = hall("#@.m....m..#");
  for (const m of s.monsters) m.hp = 999;
  s.inventory = ["piercer"];
  const after = reduce(s, { type: "use", index: 0, dir: "e" });
  const hits = after.events.flatMap((e, i) => (e.kind === "damage" ? [eventTimes(after.events)[i].start] : []));
  assert.ok(hits[1] - hits[0] >= 5 * SKILL_FX.shot.perCell);
});

test("遠距離スキルは属性の色で飛び、次の者の演出は着いてから。範囲スキルは波が広がる", () => {
  const s = hall("#@..m...#");
  s.monsters[0].hp = 999;
  s.player.skills = [{ id: "needle", cd: 0 }, { id: "whirl", cd: 0 }];
  let i = 0;
  let shot = reduce(s, { type: "skill", slot: 0, dir: "e" });
  while (!shot.events.some((e) => e.kind === "attack" && e.hit) && i < 20) shot = reduce({ ...s, rngState: ++i }, { type: "skill", slot: 0, dir: "e" });
  const list = effects(shot, s);
  const fly = list.find((x) => x.e.kind === "shot");
  const burst = list.find((x) => x.e.kind === "burst");
  assert.ok(fly && burst && burst.at - fly.at >= 3 * SKILL_FX.shot.perCell - 5);
  const times = eventTimes([...shot.events, { kind: "heal", unit: "player", amount: 1 }]);
  assert.ok((times.at(-1)?.start ?? 0) >= shot.events.length * FX.stagger + 3 * SKILL_FX.shot.perCell);
  const near = hall("#@m...#");
  near.player.skills = s.player.skills;
  assert.ok(effects(reduce(near, { type: "skill", slot: 1 }), near).some((x) => x.e.kind === "wave"));
});

test("血しぶき: 攻撃した側から奥へ飛び、倒れた敵も系統の色。外れでは出ない。動きを減らすと粒が減る", () => {
  const s = hall("#.@m..#");
  const base = /** @type {const} */ ({ kind: "attack", from: { x: 2, y: 1 }, to: { x: 3, y: 1 }, attacker: "player", target: 1 });
  const dead = { ...s, monsters: [], events: [{ ...base, hit: true, damage: 20 }] };
  const blood = (/** @type {boolean} */ reduced) => { const e = effects(dead, s, reduced).find((x) => x.e.kind === "blood")?.e; return e?.kind === "blood" ? e : null; };
  assert.equal(blood(false)?.color, BLOOD_COLORS.beast);
  assert.equal(blood(false)?.dx, 1);
  assert.ok((blood(true)?.count ?? 99) < (blood(false)?.count ?? 0));
  assert.ok(!effects({ ...s, events: [{ ...base, hit: false, damage: 0 }] }, s).some((x) => x.e.kind === "blood"));
});
