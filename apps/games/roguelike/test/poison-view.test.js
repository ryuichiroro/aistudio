// 毒のダメージの見せ方（GD 121 章）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { unitPower } from "../src/core/effective.js";
import { tickStatus } from "../src/core/skills.js";
import { effectChip, effectTip, unitEffects } from "../src/ui/effects.js";
import { eventTimes } from "../src/ui/fx-timing.js";
import { fromAscii } from "./helpers.js";

const scene = () => fromAscii(["#######", "#@...m#", "#######"], { rooms: [{ x: 1, y: 1, w: 5, h: 1 }] });
/** @param {ReturnType<typeof scene>} s */
const tick = (s) => tickStatus(s, (u) => unitPower(s, u).hp);

test("毒のダメージは、減った量と残りターンを出来事と 1 行のログに残す", () => {
  const s = scene();
  s.player.ail.poison = 2;
  s.monsters[0].ail.poison = 1;
  const before = [s.player.hp, s.monsters[0].hp];
  const lines = s.log.length;
  tick(s);
  const venoms = s.events.flatMap((e) => (e.kind === "venom" ? [e] : []));
  assert.deepEqual(venoms.map((e) => e.unit), ["player", s.monsters[0].id]);
  assert.deepEqual(venoms.map((e) => e.amount), [before[0] - s.player.hp, before[1] - s.monsters[0].hp]);
  assert.equal(s.log.length, lines + 1);
  assert.match(String(s.log.at(-1)), /毒のダメージ: .*に \d+（あと 1 ターン）、.*に \d+（毒が消えた）/);
});

test("見えない敵の分は出さない。HP 1 で減らない者は、そうとわかるように出す", () => {
  const s = fromAscii(["#######", "#@.#.m#", "#######"], { rooms: [] });
  s.monsters[0].ail.poison = 3;
  s.player.ail.poison = 3;
  s.player.hp = 1;
  const hp = s.monsters[0].hp;
  tick(s);
  assert.ok(s.monsters[0].hp < hp, "見えなくても減る");
  assert.deepEqual(s.events.flatMap((e) => (e.kind === "venom" ? [[e.unit, e.amount]] : [])), [["player", 0]]);
  assert.match(String(s.log.at(-1)), /HP 1 なので減らない/);
});

test("状態の説明の量は、実際に減る量と同じ。数字はほかの演出のあとに、全員いっしょに出す", () => {
  const s = scene();
  s.player.ail.poison = 3;
  const e = unitEffects(s, s.player).find((x) => x.id === "poison");
  assert.ok(e);
  const hp = s.player.hp;
  tick(s);
  const loss = hp - s.player.hp;
  assert.equal(e.amount, loss);
  assert.ok(effectChip(e).includes(`−${loss}`) && effectTip(e).includes(`毎ターン ${loss} のダメージ`));
  const at = { x: 1, y: 1 };
  const times = eventTimes([{ kind: "heal", unit: "player", amount: 1 }, { kind: "venom", at, unit: "player", amount: 2 }, { kind: "venom", at, unit: 5, amount: 2 }]);
  assert.ok(times[1].start > times[0].hit);
  assert.equal(times[1].start, times[2].start);
});

test("毒の量は最大 HP で決まり、今の HP が少なくても同じ", () => {
  const loss = (/** @type {number} */ rate) => {
    const s = scene();
    s.player.level = 10;
    const max = unitPower(s, s.player).hp;
    s.player.hp = Math.floor(max * rate);
    s.player.ail.poison = 2;
    const hp = s.player.hp;
    tick(s);
    return [hp - s.player.hp, Math.round(max * 0.08)];
  };
  for (const rate of [1, 0.5, 0.25]) { const [got, want] = loss(rate); assert.equal(got, want, `${rate}`); }
});
