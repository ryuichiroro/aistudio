// 主人公のスキルの整理（GD 97 章）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { reduce } from "../src/core/reduce.js";
import { cooldownOf } from "../src/core/gear-effects.js";
import { HERO_SKILLS, skillById } from "../src/data/skills.js";
import { SKILL_ELEMENTS } from "../src/data/skill-fx.js";
import { LEVEL_CHOICE } from "../src/data/passives.js";
import { fromAscii } from "./helpers.js";

const ELEMENTAL = ["crimsoncut", "frostlance", "boltthrust"];
const AILING = ["venomstab", "mistcut", "lullblow", "legsweep"];
const REMOVED = ["beckon", "needle", "sparks", "venomdrop", "vines", "shadowstep"];
const ids = HERO_SKILLS.learn.map((c) => c.id);

/** 東に敵が並ぶ state @param {string} row @param {string} skill */
function ready(row, skill) {
  const s = fromAscii(["########", row, "########"], { rooms: [{ x: 1, y: 1, w: 6, h: 1 }] });
  s.player.skills = [{ id: skill, cd: 0 }];
  s.player.level = 10;
  for (const m of s.monsters) m.hp = 9999;
  return s;
}
/** 当たるまで乱数を変えて使う @param {ReturnType<typeof ready>} s */
function strike(s) {
  for (let rngState = 1; rngState < 50; rngState++) {
    const next = reduce({ ...s, rngState }, { type: "skill", slot: 0, dir: "e" });
    if (next.events.filter((e) => e.kind === "attack" && e.attacker === "player" && e.hit).length === s.monsters.length) return next;
  }
  throw new Error("当たらない");
}

test("候補: 6 つ増え、5 つ外れた。外したスキルも、覚えている冒険では使える。どの Lv でも選べる数がある", () => {
  assert.equal(new Set(ids).size, ids.length);
  for (const id of [...ELEMENTAL, ...AILING]) assert.ok(ids.includes(id) && SKILL_ELEMENTS[id], id);
  for (const id of REMOVED) assert.ok(!ids.includes(id) && skillById(id), id);
  assert.ok(HERO_SKILLS.learn.filter((c) => c.level <= 2).length >= LEVEL_CHOICE.skills);
});

test("属性の攻撃は岩くだきと同じくらいの火力（1 ターンあたり）", () => {
  const rate = (/** @type {string} */ id) => (skillById(id).power ?? 0) / skillById(id).cooldown;
  for (const id of ELEMENTAL) assert.ok(rate(id) / rate("rockbreak") > 0.7 && rate(id) <= rate("rockbreak"), id);
  assert.equal(strike(ready("#@mm...#", "boltthrust")).monsters.every((m) => m.hp < 9999), true, "雷光突きは 2 体とも貫く");
  assert.ok(strike(ready("#@..m..#", "frostlance")).monsters[0].hp < 9999, "氷の大槍は 3 マス先へ届く");
});

test("状態異常の攻撃: ダメージと一緒にかかり、中ボスには短い", () => {
  for (const id of AILING) {
    const skill = skillById(id);
    const ail = /** @type {"sleep" | "poison" | "haze" | "bind"} */ (skill.ail);
    const turns = (/** @type {import("../src/core/reduce.js").GameState} */ s) => strike(s).monsters[0].ail[ail] ?? 0;
    const weak = ready("#@m....#", id);
    const strong = ready("#@m....#", id);
    strong.monsters[0].home = { x: 2, y: 1 };
    assert.equal(turns(weak), (skill.turns ?? 0) - 1, id);
    assert.equal(turns(strong), (skill.strongTurns ?? 0) - 1, `${id} 中ボス`);
  }
});

test("かけ続けられない: 主人公が覚える、動きを止める・状態異常のスキルは CT 8 で縮まず、効き目が先に切れる（GD 135 章）", () => {
  const hero = { passives: ["focus"], equipment: { weapon: null, armor: null, accessory: "lordheart" } };
  assert.ok(cooldownOf(hero, 10) < 10, "ふつうのスキルは縮む");
  for (const id of ids) {
    const s = skillById(id);
    if (!s.ail || s.ail === "burn") continue; // 炎上は動きを止めず、10 ターン続く（GD 262 章）
    assert.equal(cooldownOf(hero, s.cooldown, s.steady), 8, id);
    assert.ok(s.cooldown > (s.turns ?? 1), id);
  }
});
