// 自動プレイのレベルアップの選び方: 技を 6 個まで、そのあとはパッシブ。計測の skill= は、その技が候補に出たら必ず選ぶ。
import { test } from "node:test";
import assert from "node:assert/strict";
import { STYLES, decide } from "../scripts/bot.js";
import { takeHero } from "../scripts/hero-arg.js";
import { reduce } from "../src/core/reduce.js";
import { PASSIVES } from "../src/data/passives.js";
import { HERO_SKILLS } from "../src/data/skills.js";
import { fromAscii } from "./helpers.js";

const OWNED = ["rockbreak", "frostlance", "shove", "crimsoncut", "venomstab", "legsweep"];

/** 技を count 個持ち、技 2 つとパッシブ 1 つの候補が出ている @param {number} count */
function choosing(count) {
  const s = fromAscii(["#####", "#@..#", "#####"]);
  s.player.skills = OWNED.slice(0, count).map((id) => ({ id, cd: 0 }));
  s.levelChoice = { level: 5, options: [{ kind: "skill", id: "glare" }, { kind: "skill", id: "detonate" }, { kind: "passive", id: PASSIVES[0].id }], pending: [] };
  return s;
}
const pick = (/** @type {number} */ count, /** @type {string} */ skill = "") => decide(choosing(count), STYLES.careful, undefined, skill || undefined);

test("技が 5 個なら技を選び、6 個ならパッシブを選ぶ", () => {
  assert.equal(HERO_SKILLS.max, 6);
  assert.deepEqual(pick(5), { type: "choose", index: 0 });
  assert.deepEqual(pick(6), { type: "choose", index: 2 });
});

test("skill= の技が候補に出たら、6 個埋まっていても選び、忘れられる最初の技と入れ替える。出ていなければ、省いたときと同じ", () => {
  for (const count of [0, 5, 6]) {
    assert.deepEqual(pick(count, "detonate"), { type: "choose", index: 1 }, `${count} 個`);
    assert.deepEqual(pick(count, "firering"), pick(count), `${count} 個`);
  }
  let s = reduce(choosing(6), pick(6, "detonate"));
  s = reduce(s, decide(s, STYLES.careful, undefined, "detonate"));
  assert.deepEqual(s.player.skills.map((k) => k.id).sort(), [...OWNED.slice(1), "detonate"].sort());
});

test("skill= は HERO_SKILLS.learn の技だけを、hero= がなくても受け付ける", () => {
  assert.deepEqual(takeHero(["trial", "skill=detonate", "x"]), { hero: undefined, art: undefined, skill: "detonate", passive: undefined, args: ["trial", "x"] });
  assert.equal(takeHero(["hero=B", "skill=firering"]).skill, "firering");
  for (const id of ["unknown", "", "fanflame", "stepslash"]) assert.throws(() => takeHero([`skill=${id}`]), /skill/, id);
});
