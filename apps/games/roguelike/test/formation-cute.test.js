// 第3弾「かわいい系」の隊列特性（GD 207 章）: 回復・応援・明かり・拾い手。
import { test } from "node:test";
import assert from "node:assert/strict";
import { FORMATION_HEAL_INTERVAL, TALENTS } from "../src/data/talents.js";
import { formationAttackRate, formationHeal } from "../src/core/formation-talents.js";
import { pickUp, pickUpOnMove } from "../src/core/items.js";
import { sightLimit } from "../src/core/vision.js";
import { fromAscii } from "./helpers.js";

/** 図の仲間を、左上から順に指定の種族へ替える @param {string[]} rows @param {string[]} species */
function party(rows, species) {
  const s = fromAscii(rows, { level: 10 });
  species.forEach((id, i) => { s.allies[i].species = id; });
  return s;
}

test("おすそわけ: 決まったターンごとに、手が届く前後の仲間だけを上限まで回復する", () => {
  const s = party(["#######", "#MMMM@#", "#######"], ["mokori", "mochiusa", "mokori", "mokori"]);
  for (const a of s.allies) a.hp = 3;
  s.turn = FORMATION_HEAL_INTERVAL - 1;
  formationHeal(s);
  assert.deepEqual(s.allies.map((a) => a.hp), [3, 3, 3, 3], "間のターンは回復しない");
  s.turn = FORMATION_HEAL_INTERVAL;
  formationHeal(s);
  assert.deepEqual(s.allies.map((a) => a.hp), [4, 3, 4, 3], "自分とふたつ後ろは回復しない");
  s.allies[0].hp = 0;
  s.allies[2].x = 5;
  formationHeal(s);
  assert.deepEqual(s.allies.map((a) => a.hp), [0, 3, 4, 3], "倒れた仲間と離れた仲間は回復しない");
  s.allies[2].x = 3;
  s.allies[1].hp = 0;
  formationHeal(s);
  assert.equal(s.allies[2].hp, 4, "倒れた回復役は働かない");
});

test("まんなかの応援: 前後の仲間の与えるダメージが増え、端にいるときと離れたときは増えない", () => {
  const rows = ["#######", "#MMM@m#", "#######"];
  const cheer = 1 + TALENTS.formationCheer.amount;
  const s = party(rows, ["mokori", "purinhiyo", "mokori"]);
  const rates = () => s.allies.map((a) => formationAttackRate(s, a, s.monsters[0]));
  assert.deepEqual(rates(), [cheer, 1, cheer]);
  s.allies[1].hp = 0;
  assert.deepEqual(rates(), [1, 1, 1], "倒れたら働かない");
  const far = party(["#######", "#MM.M@#", "#..m..#", "#######"], ["mokori", "purinhiyo", "mokori"]);
  assert.deepEqual(far.allies.map((a) => formationAttackRate(far, a, far.monsters[0])), [cheer, 1, 1]);
  const lead = party(rows, ["purinhiyo", "mokori", "mokori"]);
  assert.deepEqual(lead.allies.map((a) => formationAttackRate(lead, a, lead.monsters[0])), [1, 1, 1], "先頭では働かない");
});

test("先導の星明かり: 先頭で主人公の隣にいると、暗闇の大ボスの部屋だけ視界が広がる", () => {
  const s = party(["########", "#MM@..B#", "#......#", "########"], ["mokori", "hoshikuzu"]);
  s.bossRoom = { x: 1, y: 1, w: 6, h: 2 };
  s.monsters[0].species = "sumikui";
  const base = sightLimit(s);
  assert.ok(base);
  s.allies.reverse();
  assert.equal(sightLimit(s), base + TALENTS.formationLight.amount);
  s.allies[0].x = 1;
  assert.equal(sightLimit(s), base, "主人公から離れると働かない");
  s.allies[0].x = 2;
  s.monsters[0].species = "mayuqueen";
  const queen = sightLimit(s);
  s.allies.reverse();
  assert.equal(sightLimit(s), queen, "暗闇を使わない大ボスでは変わらない");
});

test("先頭の拾い手: 足元が空の移動で隣の道具を 1 か所だけ拾い、足元と手動の拾うは今までどおり", () => {
  const make = () => {
    const s = party(["#####", "#M@.#", "#...#", "#####"], ["omochabako"]);
    s.items = [{ kind: "herb", x: 3, y: 1 }, { kind: "herb", x: 3, y: 2 }];
    return s;
  };
  const near = make();
  pickUpOnMove(near);
  assert.equal(near.items.length, 1);
  assert.equal(near.inventory.length, 1);
  const manual = make();
  pickUp(manual);
  assert.equal(manual.items.length, 2, "手動の拾うは足元だけ");
  const foot = make();
  foot.items.push({ kind: "herb", x: 2, y: 1 });
  pickUpOnMove(foot);
  assert.deepEqual(foot.items.map((i) => i.x), [3, 3], "足元を先に拾う");
  const other = make();
  other.allies[0].species = "mokori";
  pickUpOnMove(other);
  assert.equal(other.items.length, 2);
});
