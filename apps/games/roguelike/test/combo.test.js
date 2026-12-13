// 状態異常の決め技（GD 133 章）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { allyAttack, playerAttack } from "../src/core/actions.js";
import { createMonster } from "../src/core/monster.js";
import { strikeWith } from "../src/core/skill-strike.js";
import { COMBO } from "../src/data/rules.js";
import { reduce } from "../src/core/reduce.js";
import { skillById } from "../src/data/skills.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */
/** @typedef {Partial<import("../src/core/skills.js").Ailments>} Ail */

/** 同じ乱数で 1 回攻撃したあとの state と、減った HP @param {(s: GameState, rng: import("@kit/rng").Rng) => void} act @param {Ail} ail */
function hit(act, ail) {
  const s = fromAscii(["######", "#@m..#", "######"], { rooms: [{ x: 1, y: 1, w: 4, h: 1 }] });
  s.player.level = 10;
  s.monsters[0].hp = 9999;
  Object.assign(s.monsters[0].ail, ail);
  act(s, createRng(1));
  return { s, lost: 9999 - s.monsters[0].hp };
}
const skill = (/** @type {string} */ id) => (/** @type {GameState} */ s, /** @type {import("@kit/rng").Rng} */ rng) => strikeWith(s, rng, s.player, s.monsters[0], skillById(id), false);
const attack = (/** @type {GameState} */ s, /** @type {import("@kit/rng").Rng} */ rng) => playerAttack(s, rng, 0);

test("眠った敵への最初の一撃は、通常の攻撃もスキルも仲間も 1.5 倍。当たると起きる", () => {
  const ally = (/** @type {GameState} */ s, /** @type {import("@kit/rng").Rng} */ rng) => {
    const a = { ...createMonster(createRng(2), { id: 90, species: "mokori", level: 10, x: 1, y: 1 }), exp: 0, regen: 0, hidden: 0, equipment: { weapon: null, armor: null, accessory: null } };
    allyAttack(s, rng, /** @type {import("../src/core/monster.js").Ally} */ (a), 0);
  };
  for (const act of [attack, skill("rockbreak"), ally]) {
    const plain = hit(act, {}).lost;
    const { s, lost } = hit(act, { sleep: 3 });
    assert.ok(plain > 0);
    assert.equal(lost, Math.floor(plain * COMBO.rate));
    assert.equal(s.monsters[0].ail.sleep, 0);
    assert.match(s.log.join("\n"), /眠りの隙/);
  }
});

test("紅蓮斬りは毒の敵、氷の大槍は足止め中の敵に 1.5 倍。ほかの状態異常やほかのスキルでは増えない", () => {
  for (const [id, prey, other] of /** @type {const} */ ([["crimsoncut", "poison", "bind"], ["frostlance", "bind", "poison"]])) {
    const plain = hit(skill(id), {}).lost;
    assert.ok(plain > 0);
    assert.equal(hit(skill(id), { [prey]: 3 }).lost, Math.floor(plain * COMBO.rate), id);
    assert.equal(hit(skill(id), { [other]: 3 }).lost, plain, id);
  }
  assert.equal(hit(skill("rockbreak"), { poison: 3, bind: 3 }).lost, hit(skill("rockbreak"), {}).lost);
});

test("渾身の一撃は、足止め中か眠っている敵に必ず当たる。ほかは 80% のまま（GD 137 章）", () => {
  const hits = (/** @type {Partial<import("../src/core/monster.js").Monster>} */ state, /** @type {Ail} */ ail = {}) => {
    let n = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const s = fromAscii(["######", "#@m..#", "######"], { rooms: [{ x: 1, y: 1, w: 4, h: 1 }] });
      Object.assign(s.monsters[0], { hp: 9999 }, state);
      Object.assign(s.monsters[0].ail, ail);
      strikeWith(s, createRng(seed), s.player, s.monsters[0], skillById("allout"), false);
      if (s.monsters[0].hp < 9999) n++;
    }
    return n;
  };
  for (const ail of [{ bind: 2 }, { sleep: 2 }]) assert.equal(hits({}, ail), 200);
  assert.equal(hits({ sleep: 2 }), 200, "眠り粉");
  assert.equal(hits({ dormant: true }), 200, "最初から眠っている");
  for (const ail of [{}, { poison: 2 }]) assert.ok(hits({}, ail) > 130 && hits({}, ail) < 190);
});

test("敵の攻撃では増えない", () => {
  const taken = (/** @type {Ail} */ ail) => {
    const s = fromAscii(["######", "#@m..#", "######"], { rooms: [{ x: 1, y: 1, w: 4, h: 1 }] });
    s.player.hp = 9999;
    Object.assign(s.player.ail, ail);
    strikeWith(s, createRng(1), s.monsters[0], s.player, skillById("crimsoncut"), true);
    return 9999 - s.player.hp;
  };
  assert.ok(taken({}) > 0);
  assert.equal(taken({ sleep: 3, poison: 3 }), taken({}));
});

test("足払い: 当たった敵はそのターン何もできない。仲間に打たれても、中ボスでも、速い敵でも同じ。次のターンは攻撃してくる（GD 144 章）", () => {
  for (const strong of [false, true]) {
    let landed = 0;
    let struck = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const s = fromAscii(["######", "#@m..#", "#M...#", "######"], { rooms: [{ x: 1, y: 1, w: 4, h: 2 }] });
      Object.assign(s, { rngState: seed });
      Object.assign(s.player, { hp: 9999, level: 1, skills: [{ id: "legsweep", cd: 0 }] });
      Object.assign(s.monsters[0], { hp: 9999, level: 20, skills: [], ...(strong ? { home: { x: 2, y: 1 }, alert: 0 } : {}) });
      s.allies[0].hp = 9999;
      const t = reduce(s, { type: "skill", slot: 0, dir: "e" });
      const byFoe = (/** @type {GameState} */ g) => g.events.filter((e) => e.kind === "attack" && e.attacker === s.monsters[0].id).length;
      if (!t.events.some((e) => e.kind === "attack" && e.attacker === "player" && e.hit)) continue;
      landed++;
      assert.equal(byFoe(t), 0, `${seed}`);
      assert.match(t.log.join("\n"), /ひるんで動けない/);
      assert.ok(t.monsters[0].ail.bind > 0);
      if (byFoe(reduce(t, { type: "wait" })) > 0) struck++;
    }
    assert.ok(landed > 20 && struck > 0, `${landed} ${struck}`);
  }
});
