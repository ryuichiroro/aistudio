// 特性を持つモンスター（GD 86 章）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRng } from "@kit/rng";
import { allyAttack, damageEnemy, enemyAttack, hurtParty, playerAttack } from "../src/core/actions.js";
import { copyState } from "../src/core/copy.js";
import { allyPower, monsterPower } from "../src/core/effective.js";
import { enterFloor } from "../src/core/floor.js";
import { monsterStats, pickSpecies } from "../src/core/monster.js";
import { initialSkills } from "../src/core/skills.js";
import { TALENTED_SPECIES } from "../src/data/monsters3.js";
import { BOSS_UNLOCK_SPECIES } from "../src/data/boss-unlock.js";
import { FLOORS } from "../src/data/rules.js";
import { skillById } from "../src/data/skills.js";
import { TALENTS } from "../src/data/talents.js";
import { themesForFloor } from "../src/data/themes/index.js";
import { cardModel } from "../src/ui/card-model.js";
import { fromAscii } from "./helpers.js";

/** 主人公の右に仲間、その右に敵。種族は species にそろえる @param {string} species */
function scene(species) {
  const s = fromAscii(["#######", "#@Mm..#", "#.....#", "#######"], { rooms: [{ x: 1, y: 1, w: 5, h: 2 }] });
  for (const u of [...s.allies, ...s.monsters]) { u.species = species; u.skills = []; u.hp = monsterStats(u).hp; }
  return s;
}

test("4 種は特性を 1 つずつ持ち、出てくる階のすべてで住みかの景色に出る", () => {
  const talents = new Set([...TALENTED_SPECIES, ...BOSS_UNLOCK_SPECIES].flatMap((s) => s.talent ? [s.talent] : []));
  assert.deepEqual([...talents].sort(), Object.entries(TALENTS).filter(([, t]) => !t.kind).map(([id]) => id).sort()); // kind つきは大ボスの固有特性（GD 183 章）
  for (const s of TALENTED_SPECIES) {
    const themes = /** @type {readonly string[]} */ (s.themes);
    const used = new Set();
    for (let f = s.floors.min; f <= s.floors.max; f++) {
      const here = themesForFloor(f, f === FLOORS.last).filter((t) => themes.includes(t.id));
      assert.ok(here.length > 0, `${s.id} ${f}F`);
      for (const t of here) {
        used.add(t.id);
        const rng = createRng(7);
        assert.ok(Array.from({ length: 1500 }, () => pickSpecies(rng, f, t.id)).includes(s.id), `${s.id} ${f}F ${t.id}`);
      }
    }
    assert.equal(used.size, themes.length, s.id);
    if (s.trait === "shooter") for (let seed = 1; seed <= 30; seed++) assert.ok(initialSkills(createRng(seed), s.id, s.floors.max).some((k) => skillById(k.id).kind === "ranged"), `${s.id} ${seed}`);
  }
});

test("暁のよみがえり: 1 度だけ半分の HP で立ち上がる。仲間は階が変わるとまた使える", () => {
  const d = scene("akenotori");
  const [foe] = d.monsters;
  const [ally] = d.allies;
  const max = monsterStats(foe).hp;
  foe.ail.poison = 3;
  damageEnemy(d, createRng(1), foe, 999, d.player);
  assert.deepEqual([d.monsters.length, foe.hp, foe.ail.poison, d.kills], [1, Math.floor(max / 2), 0, 0]);
  damageEnemy(d, createRng(1), foe, 999, d.player);
  assert.deepEqual([d.monsters.length, d.kills], [0, 1]);
  hurtParty(d, ally, 999);
  assert.deepEqual([d.allies.length, ally.hp, ally.reborn], [1, Math.floor(allyPower(ally).hp / 2), true]);
  assert.equal(d.allyPick?.who, ally.id);
  assert.equal(ally.level, Math.max(1, d.player.level - 1));
  const next = copyState(d);
  enterFloor(next, createRng(3));
  assert.equal(next.allies[0].reborn, undefined);
  hurtParty(d, ally, 999);
  assert.equal(d.allies.length, 0);
});

test("鏡の肌: 敵なら攻撃した者へ（HP 1 で止まる）、仲間なら攻撃した敵へはね返す", () => {
  const s = scene("ginkagami");
  let back = 0;
  for (let seed = 1; seed <= 20; seed++) {
    const d = copyState(s);
    d.monsters[0].hp = 500;
    d.player.hp = 2;
    playerAttack(d, createRng(seed), 0);
    assert.equal(d.status, "playing");
    assert.equal(d.player.hp < 2, d.monsters[0].hp < 500, "当たったときだけ");
    if (d.player.hp === 1) back++;
    const e = copyState(s);
    e.allies[0].hp = e.monsters[0].hp = 500;
    enemyAttack(e, createRng(seed), e.monsters[0], e.allies[0]);
    assert.equal(e.monsters[0].hp < 500, e.allies[0].hp < 500);
  }
  assert.ok(back > 10, String(back));
});

test("逆鱗: HP が半分以下の間だけ攻撃が 1.5 倍。申し出のカード（HP 0）では上がらない", () => {
  const s = scene("houryuu");
  for (const [u, power] of /** @type {const} */ ([[s.allies[0], allyPower], [s.monsters[0], monsterPower]])) {
    const calm = power(/** @type {any} */ (u)).atk;
    const max = power(/** @type {any} */ (u)).hp;
    u.hp = Math.floor(max / 2);
    assert.equal(power(/** @type {any} */ (u)).atk, Math.floor(calm * 1.5));
    u.hp = 0;
    assert.equal(power(/** @type {any} */ (u)).atk, calm);
  }
});

test("夜の渇き: 通常の攻撃が当たると、敵も仲間も HP を回復する", () => {
  const s = scene("yorukou");
  let healed = 0;
  for (let seed = 1; seed <= 20; seed++) {
    const d = copyState(s);
    d.allies[0].hp = 1;
    d.monsters[0].hp = 500;
    allyAttack(d, createRng(seed), d.allies[0], 0);
    assert.equal(d.allies[0].hp > 1, d.monsters[0].hp < 500);
    if (d.allies[0].hp > 1) healed++;
    const e = copyState(s);
    e.monsters[0].hp = 1;
    e.allies[0].hp = 500;
    enemyAttack(e, createRng(seed), e.monsters[0], e.allies[0]);
    assert.equal(e.monsters[0].hp > 1, e.allies[0].hp < 500);
  }
  assert.ok(healed > 10, String(healed));
});

test("カードでは、スキルの前に特性を説明つきで出す", () => {
  const [ally] = scene("yorukou").allies;
  assert.equal(cardModel(ally).skills[0].name, `特性: ${TALENTS.leech.name}`);
  assert.ok(cardModel(ally).skills[0].tip.includes(TALENTS.leech.desc));
  assert.equal(cardModel(scene("mokori").allies[0]).skills.length, 0);
});
