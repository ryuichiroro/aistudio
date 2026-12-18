// スキルのリワークと、仲間・敵のスキルの使い方（GD 163 章）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { chooseSkill, trySkill, useSkill } from "../src/core/skill-ai.js";
import { monsterStats } from "../src/core/monster.js";
import { SKILLS, skillById } from "../src/data/skills.js";
import { fromAscii } from "./helpers.js";

const ROOM = { rooms: [{ x: 1, y: 1, w: 7, h: 3 }] };
/** 仲間 M が使うスキルを ids にした場面 @param {string[]} rows @param {...string} ids */
function scene(rows, ...ids) {
  const s = fromAscii(["#########", ...rows, "#########"], ROOM);
  s.floor = 3;
  s.allies[0].skills = ids.map((id) => ({ id, cd: 0 }));
  for (const m of s.monsters) { m.hpRate = 50; m.hp = monsterStats(m).hp; }
  const a = s.allies[0];
  return { s, a, choose: () => chooseSkill(s, a, s.monsters, [s.player, ...s.allies]) };
}
/** 当たったときのダメージ @param {ReturnType<typeof scene>} x @param {number} [target] */
function damage({ s, a }, target = 0) {
  for (let seed = 1; seed < 60; seed++) {
    const d = structuredClone(s);
    const user = d.allies[d.allies.findIndex((u) => u.id === a.id)];
    useSkill(d, { ...createRng(seed), float: () => 0.5 }, user, { slot: 0, targets: [d.monsters[target]] }, false);
    const hits = d.events.flatMap((e) => (e.kind === "attack" ? [e] : []));
    if (hits.length > 0 && hits.every((e) => e.hit)) return hits.reduce((n, e) => n + e.damage, 0);
  }
  throw new Error("当たらない");
}

test("火の輪は仲間が使っても 2 マス以内の敵すべてに届く。範囲 1 の技は隣の敵だけ。1 体なら使わない", () => {
  const rows = ["#@......#", "#.m.M.m.#", "#.......#"];
  assert.equal(scene(rows, "firering").choose()?.targets.length, 2);
  assert.equal(scene(rows, "whirl").choose(), null);
  assert.equal(scene(["#@......#", "#.m.M...#", "#.......#"], "firering").choose(), null);
});

test("とどめ噛みは相手の HP が半分以下になるまで温存し、条件を満たせば並び順より先に使う", () => {
  const x = scene(["#@......#", "#...Mm..#", "#.......#"], "rockbreak", "finisher");
  assert.equal(x.choose()?.slot, 0);
  x.a.skills[0].cd = 3;
  assert.equal(x.choose(), null);
  x.a.skills[0].cd = 0;
  x.s.monsters[0].hp = Math.floor(x.s.monsters[0].hp / 3);
  assert.equal(x.choose()?.slot, 1);
});

test("遠距離の条件つきの技は、ほかに使える技がなければ条件を満たさなくても撃つ", () => {
  const x = scene(["#@......#", "#..M.m..#", "#.......#"], "grudgefire", "needle");
  x.a.hp = monsterStats(x.a).hp;
  x.a.skills[1].cd = 2;
  assert.equal(x.choose()?.slot, 0);
  x.a.skills = [{ id: "needle", cd: 0 }, { id: "icicle", cd: 0 }];
  assert.equal(x.choose()?.slot, 0);
  x.s.monsters[0].ail.bind = 3;
  assert.equal(x.choose()?.slot, 1, "足止めした敵には、つらら飛ばしを先に使う");
});

test("仲間の連携: つららは足止め、棘の実は毒の敵に強くなる", () => {
  for (const [id, ail] of /** @type {const} */ ([["icicle", "bind"], ["thornshot", "poison"]])) {
    const x = scene(["#@......#", "#..M.m..#", "#.......#"], id);
    x.a.level = 20;
    const plain = damage(x);
    x.s.monsters[0].ail[ail] = 3;
    assert.ok(Math.abs(damage(x) - plain * 1.5) <= 2, id); // 端数の切り捨ての分だけずれる
  }
});

test("しびれ放電は隣の敵へ 1 体だけ広がり、鎮めの鐘は範囲の敵すべてに効く", () => {
  const rows = ["#@...m..#", "#...Mm..#", "#....m..#"];
  const zap = scene(rows, "zap");
  assert.ok(trySkill(zap.s, createRng(1), zap.a));
  assert.equal(zap.s.monsters.filter((m) => m.ail.bind > 0).length, 2);
  const bell = scene(rows, "hushbell");
  assert.ok(trySkill(bell.s, createRng(1), bell.a));
  assert.ok(bell.s.monsters.every((m) => m.buff?.atk === 0.8));
});

test("若芽のしずくは、弱った味方がいれば範囲の傷ついた味方をまとめて回復する", () => {
  const x = scene(["#@M.....#", "#.......#", "#.......#"], "buddew");
  x.a.level = 20;
  x.a.hp = monsterStats(x.a).hp - 1;
  assert.equal(x.choose(), null);
  x.s.player.hp = 1;
  assert.equal(x.choose()?.targets.length, 2);
});

test("ドリル突きは硬い敵に、葦の通し矢は遠い敵に強い", () => {
  const drill = scene(["#@......#", "#..Mm...#", "#.......#"], "drill");
  const rock = scene(["#@......#", "#..Mm...#", "#.......#"], "rockbreak");
  for (const x of [drill, rock]) { x.a.level = 20; Object.assign(x.s.monsters[0], { level: 20, power: 1.5 }); }
  assert.ok(damage(drill) > damage(rock));
  const near = scene(["#@......#", "#.M.m...#", "#.......#"], "reedshaft");
  const far = scene(["#@......#", "#.M...m.#", "#.......#"], "reedshaft");
  near.a.level = far.a.level = 20;
  assert.ok(damage(far) > damage(near) * 1.2);
});

test("1 体にしか効かない技の説明は「1 体」、まとめて効く技は「すべて」と書く", () => {
  for (const s of SKILLS.filter((k) => ["status", "hex"].includes(k.kind) && (k.range ?? 1) > 1)) {
    if (/まっすぐ/.test(s.desc)) continue;
    assert.match(s.desc, s.all ? /敵すべて/ : /敵 1 体/, s.name);
  }
  assert.match(skillById("firering").desc, /2 マス以内の敵すべて/);
});
