// 主人公の数値と、画面に出る説明文の数字が同じ。計測用の記録は、ふつうの冒険にも主人公の指定がない冒険にも影響しない（GD 249 章）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame, reduce } from "../src/core/reduce.js";
import { HERO_KITS, heroKit } from "../src/data/heroes.js";
import { heroCount, recordHero } from "../scripts/balance-hero.js";
import { STYLES, decide } from "../scripts/bot.js";

const percent = (/** @type {number} */ n) => `${Math.round(n * 100)}%`;
/** @param {string} text @param {(string | number | undefined)[]} parts */
const says = (text, ...parts) => { for (const p of parts) assert.ok(p !== undefined && text.includes(String(p)), `「${text}」に ${p}`); };

test("特性・弱点・専用技・大技の説明文の数字が、効き目の数値と同じ", () => {
  for (const kit of Object.values(HERO_KITS)) {
    const { assist, swap, pack } = kit.trait;
    const { farSkill, attack } = kit.weak;
    if (assist) says(kit.trait.text, percent(assist.rate), `${assist.max} 体まで`);
    if (swap) says(kit.trait.text, percent(swap.heal), percent(swap.power), `${swap.every} ターン`);
    if (pack) says(kit.trait.text, percent(pack.rate), `${pack.range} マス以内`, `${pack.max} 体まで`);
    if (farSkill) { says(kit.weak.text, percent(1 - farSkill.rate), `${farSkill.from} マス以上`); says(kit.weak.brief, percent(1 - farSkill.rate)); }
    if (attack) { says(kit.weak.text, percent(1 - attack.rate)); says(kit.weak.brief, percent(1 - attack.rate)); }
    const rate = assist?.rate ?? swap?.power ?? pack?.rate ?? 0;
    says(kit.trait.brief, percent(rate));
    const { skill } = kit;
    if (skill.power) says(skill.desc, `×${skill.power}）`, `${skill.stepIn} マス以内`);
    if (skill.alone) says(skill.desc, `${skill.range} マス以内`, `${skill.alone} マスまで`);
    if (skill.incite) says(skill.desc, `${skill.range} マス以内`, `${skill.turns} ターン`, percent(skill.incite));
    for (const { skill: art, brief } of kit.arts) {
      const heals = art.art?.kind === "breath";
      if (art.power) says(art.desc, heals ? percent(art.power) : `×${art.power % 1 === 0 ? art.power.toFixed(1) : art.power}`);
      if (art.art?.ally) says(art.desc, `×${art.art.ally}`);
      if (art.art?.rate) says(art.desc, `${art.art.rate} 倍`);
      if (art.turns) { says(art.desc, art.turns); says(brief, art.turns); }
    }
  }
});

/** 自動プレイで steps 手進める @param {import("../src/data/hero-look.js").HeroId} [hero] @param {boolean} [counted] */
function play(hero, counted = false, steps = 250) {
  let s = createGame(3, { hero });
  const count = heroCount();
  for (let i = 0; i < steps && s.status === "playing"; i++) {
    const before = s;
    const action = decide(s, STYLES.careful);
    s = reduce(s, action);
    if (!counted) continue;
    const kept = JSON.stringify([before, s]);
    recordHero(count, before, s, action);
    assert.equal(JSON.stringify([before, s]), kept);
  }
  return { s, count };
}

test("計測の記録は冒険を変えず、使った数を数える。主人公の指定がなければ何も数えない", () => {
  for (const hero of /** @type {const} */ (["A", "B", "C"])) {
    const { s, count } = play(hero, true);
    assert.deepEqual(s, play(hero).s, hero);
    assert.ok(count.fight > 0 && count.traitBase > 0, hero);
  }
  assert.deepEqual(play(undefined, true).count, heroCount());
});

test("主人公の指定がない冒険には、特性・専用技・大技の印が何も付かない", () => {
  const { s } = play();
  assert.equal(heroKit(s.hero), null);
  assert.ok(!s.player.skills.some((k) => Object.values(HERO_KITS).some((kit) => kit.skill.id === k.id)));
  for (const key of ["artChoice", "encore", "breath", "quarry"]) assert.ok(!(key in s) || !(/** @type {any} */ (s))[key], key);
  assert.equal(s.player.art, undefined);
});
