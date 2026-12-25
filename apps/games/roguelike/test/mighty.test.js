// 中ボスを仲間にする・赤いオーラ・レベルアップの選択の音（GD 51 章）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { reduce } from "../src/core/reduce.js";
import { copyState } from "../src/core/copy.js";
import { damageEnemy } from "../src/core/actions.js";
import { allyFromOffer, recruitChance, rollRecruit } from "../src/core/allies.js";
import { createMidBoss, createMonster, monsterName, monsterStats } from "../src/core/monster.js";
import { MIDBOSS } from "../src/data/rules.js";
import { UNIQUE_MIDBOSSES } from "../src/data/midbosses.js";
import { LEARNSETS, SKILL_RULES, skillById } from "../src/data/skills.js";
import { SFX } from "../src/data/sound.js";
import { cardGlow, drawCrown, isCrowned, isMighty } from "../src/ui/rank-aura.js";
import { cardModel, withoutBuff } from "../src/ui/card-model.js";
import { soundCues } from "../src/ui/sound-cues.js";
import { actionSelection } from "../src/ui/selection-sound.js";
import { fromAscii } from "./helpers.js";

const ROOM = ["#######", "#@....#", "#.....#", "#######"];
/** 中ボスが 1 体いる部屋 @param {string} species */
function lair(species) {
  const s = fromAscii(ROOM, { rooms: [{ x: 1, y: 1, w: 5, h: 2 }] });
  s.monsters = [createMidBoss(createRng(3), { id: 50, species, floor: 2, x: 4, y: 1 })];
  s.nextId = 60;
  return s;
}

test("どの中ボスも、倒すと仲間になりたがることがあり、仲間にすると倍率と持ち場が外れ、スキルは残り、あとから覚えるスキルもある", () => {
  for (const { species } of UNIQUE_MIDBOSSES) {
    const s = lair(species);
    let offers = 0;
    for (let seed = 1; seed <= 300; seed++) {
      const d = copyState(s);
      d.monsters = [];
      rollRecruit(d, createRng(seed), s.monsters[0]);
      if (d.offer) offers += 1;
    }
    const rate = recruitChance(species, 1, 0);
    assert.ok(rate >= MIDBOSS.recruitRate && offers > 0 && offers < 300, `${species} ${offers}`);
    const d = copyState(s);
    d.monsters = [];
    for (let seed = 1; !d.offer; seed++) rollRecruit(d, createRng(seed), s.monsters[0]);
    const ally = allyFromOffer(d, d.offer);
    assert.deepEqual([ally.home, ally.scale], [null, 1], species);
    assert.ok(monsterStats(ally).hp < monsterStats(s.monsters[0]).hp, species);
    assert.deepEqual(ally.skills.map((k) => k.id), LEARNSETS[species].fixed, species);
    assert.ok(LEARNSETS[species].learn.length > 0 && LEARNSETS[species].learn.length + ally.skills.length <= SKILL_RULES.max && LEARNSETS[species].learn.every((l) => skillById(l.id)), species);
    assert.ok(!monsterName(ally).includes("◆"));
    assert.deepEqual(cardModel(ally).badges, ["boss"]);
    assert.ok(isMighty(ally) && cardGlow(ally, 2) !== "", species);
  }
});

test("分かれた中ボスは、最後の 1 体を倒すまで仲間にならない。大ボスは仲間にならない", () => {
  const s = lair("wakaremochi");
  s.monsters.push({ ...structuredClone(s.monsters[0]), id: 51, x: 5 });
  for (let seed = 1; seed <= 50; seed++) {
    const d = copyState(s);
    damageEnemy(d, createRng(seed), d.monsters[0], 9999, d.player);
    assert.equal(d.offer, null);
  }
  assert.equal(recruitChance("ooguro", 30, 1), 0);
});

test("仲間にした中ボスは、ターンを進めても仕掛けを起こさず、ふつうの仲間として戦う", () => {
  for (const { species } of UNIQUE_MIDBOSSES) {
    let s = lair(species);
    const boss = s.monsters[0];
    s.allies = [{ ...allyFromOffer(s, { ...boss }), x: 2, y: 1 }];
    s.monsters = [createMonster(createRng(1), { id: 70, species: "mokori", level: 1, x: 5, y: 1, scale: 1 })];
    s.monsters[0].hp = 999;
    s.player.hp = 999;
    let acted = false;
    for (let i = 0; i < 12; i++) {
      s = reduce(s, { type: "wait" });
      acted ||= s.events.some((e) => (e.kind === "attack" && e.attacker === s.allies[0]?.id) || (e.kind === "skill" && e.unit === s.allies[0]?.id));
      assert.equal(s.allies.length, 1, species);
      assert.ok(!s.marks?.length && s.monsters.length === 1, species);
    }
    assert.ok(acted, `${species} が戦う`);
  }
});

test("赤いオーラは中ボス・大ボス・ぬしだけ", () => {
  const m = createMonster(createRng(1), { id: 1, species: "mokori", level: 1, x: 0, y: 0 });
  assert.equal(isMighty(m), false);
  assert.equal(isMighty({ ...m, nushi: true }), true);
  assert.equal(isMighty({ ...m, species: "nagihara" }), true);
});

test("レベルアップの選択: スキルとパッシブで違う音。枠が埋まっていれば、忘れるスキルを選んだときに覚えた音", () => {
  const s = fromAscii(ROOM);
  s.levelChoice = { level: 2, options: [{ kind: "skill", id: "needle" }, { kind: "passive", id: "harvest" }], pending: [] };
  const heard = (/** @type {typeof s} */ from, /** @type {import("../src/core/reduce.js").Action} */ action) => {
    const next = reduce(from, action);
    return { next, choice: actionSelection(from, next, action), names: soundCues(from, next, action, 1).map((c) => c.name) };
  };
  assert.equal(heard(s, { type: "choose", index: 0 }).choice, "learn");
  assert.equal(heard(s, { type: "choose", index: 1 }).choice, "passive");
  assert.deepEqual(heard(s, { type: "choose", index: 0 }).names, [], "決定音が結果の音を兼ねる");
  assert.equal(heard(s, { type: "choose", index: 9 }).choice, "blocked");
  const full = copyState(s);
  full.player.skills = ["rockbreak", "shell", "whirl", "glare", "kinship", "rally"].map((id) => ({ id, cd: 0 }));
  const waiting = heard(full, { type: "choose", index: 0 });
  assert.equal(waiting.choice, "confirm");
  assert.deepEqual(waiting.names, []);
  assert.equal(heard(waiting.next, { type: "learn", forget: 0 }).choice, "learn");
  const declined = heard(waiting.next, { type: "learn", forget: null });
  assert.equal(declined.choice, "cancel");
  assert.deepEqual(declined.names, []);
  assert.ok(SFX.learn.length > 0 && SFX.passive.length > 0);
});

test("ランク S の中ボスだけが派手なオーラ: 仲間になっても続き、ぬし・雑魚の S と S でない中ボスはふつう（GD 111 章）", () => {
  const ivs = (/** @type {number} */ n) => ({ hp: n, atk: n, def: n, spd: n, luk: n });
  const id = UNIQUE_MIDBOSSES[0].species;
  assert.ok(isCrowned({ species: id, ivs: ivs(15) }), "仲間（持ち場なし）");
  assert.ok(isCrowned({ species: id, ivs: ivs(15), home: { x: 1, y: 1 } }));
  assert.ok(!isCrowned({ species: id, ivs: ivs(7) }));
  assert.ok(!isCrowned({ species: "mokori", ivs: ivs(15) }));
  assert.notEqual(cardGlow({ species: id, ivs: ivs(15) }, 2), cardGlow({ species: id, ivs: ivs(7) }, 2));
  /** @type {string[]} */
  const calls = [];
  const ctx = /** @type {any} */ (new Proxy({}, { get: (_, k) => (k === "createRadialGradient" ? () => ({ addColorStop() {} }) : (/** @type {number[]} */ ...a) => { calls.push(String(k)); assert.ok(a.every((n) => Number.isFinite(n))); }), set: () => true }));
  for (const reduced of [false, true]) drawCrown(ctx, 0, 0, 64, 4, 1234, reduced);
  assert.ok(calls.includes("arc") && calls.includes("fill"));
  assert.equal(calls.filter((c) => c === "save").length, calls.filter((c) => c === "restore").length);
});

test("入れ替えの比較: スキルの一時的な能力アップ・ダウンを含めず、元の仲間は変えない", () => {
  const s = lair(UNIQUE_MIDBOSSES[0].species);
  const ally = { ...s.monsters[0], equipment: {}, buff: null };
  const plain = cardModel(/** @type {any} */ (ally));
  for (const mult of [1.5, 0.5]) {
    const buffed = /** @type {any} */ ({ ...ally, buff: { atk: mult, def: mult, turns: 5 } });
    assert.notDeepEqual(cardModel(buffed).stats, plain.stats, "ステータス画面は込みの値");
    assert.deepEqual(cardModel(withoutBuff(buffed)), plain);
    assert.equal(buffed.buff.turns, 5);
  }
});
