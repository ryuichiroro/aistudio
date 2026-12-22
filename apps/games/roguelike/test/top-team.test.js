// 実績「至高の絆」と仲間の極意（GD 195 章）: 3 体同時の SS、出発時に連れて行ける数、能力の倍率、前の版の保存の変換。
import assert from "node:assert/strict";
import { test } from "node:test";
import { createRng } from "@kit/rng";
import { recordsOf } from "../src/core/achievements.js";
import { hurtParty } from "../src/core/actions.js";
import { emptyDex } from "../src/core/dex.js";
import { allyPower, monsterPower, playerPower } from "../src/core/effective.js";
import { emptyExpeditions, startWithStock } from "../src/core/expeditions.js";
import { allyGainExp } from "../src/core/progress.js";
import { createGame, reduce } from "../src/core/reduce.js";
import { bringBack } from "../src/core/revive.js";
import { isSavedGame } from "../src/core/save.js";
import { ACHIEVEMENTS, ACHIEVEMENT_STORE } from "../src/data/achievements.js";
import { createAchievements, createAchievementStore } from "../src/input/achievements.js";
import { achievementRows } from "../src/ui/achievements.js";
import { fromAscii } from "./helpers.js";

const none = { cleared: false, topAlly: false, topTeam: false, nushi: 0, fuse: 0, heroMax: false, allyMax: false };
const SS = { hp: 15, atk: 15, def: 15, spd: 15, luk: 15 };
const S = { ...SS, luk: 14 };
const LOG = "実績『至高の絆』を達成！ 出発時に選べる仲間が2体に増えた";
const RATE = ACHIEVEMENTS.find((a) => a.id === "topAlly")?.allyRate ?? 0;

/** @param {unknown} [raw] 最初から入っている保存データ */
function memory(raw) {
  const data = new Map(raw === undefined ? [] : [[ACHIEVEMENT_STORE.key, JSON.stringify(raw)]]);
  return { getItem: (/** @type {string} */ key) => data.get(key) ?? null, setItem: (/** @type {string} */ key, /** @type {string} */ value) => data.set(key, value) };
}

const open = (storage = memory(), records = none) => createAchievements({ store: createAchievementStore(storage), records, enabled: true });

/** 仲間 3 体のうち count 体が SS（ほかは S）の state @param {number} count */
function team(count) {
  const s = fromAscii(["########", "#@MKU..#", "#......#", "########"], { level: 10 });
  assert.equal(s.allies.length, 3);
  s.allies.forEach((a, i) => { a.ivs = { ...(i < count ? SS : S) }; });
  return s;
}

test("3 体で小さなパレード、SS が 1 体で至高の相棒、SS が 3 体同時で至高の絆も達成する", () => {
  for (const [count, ids, slots] of /** @type {const} */ ([[0, [], 1], [1, ["topAlly"], 1], [2, ["topAlly"], 1], [3, ["topAlly", "topTeam"], 2]])) {
    const flow = open();
    const after = flow.check(team(count));
    assert.deepEqual(flow.done(), ["fullParty", ...ids]);
    assert.equal(flow.departSlots(), slots);
    assert.equal(after.log.includes(LOG), count === 3);
    assert.equal(flow.check(after), after, "二度は知らせない");
  }
});

test("同時でなければ達成しない。そろったターンに倒れた仲間は数え、前に倒れた仲間は数えない", () => {
  const same = team(3);
  hurtParty(same, same.allies[2], 9999);
  assert.equal(same.allies.length, 2);
  const flow = open();
  flow.check(same);
  assert.ok(flow.done().includes("topTeam"));
  const later = open();
  later.check({ ...same, events: [] });
  assert.deepEqual(later.done(), ["topAlly"]);
});

test("達成したその場で保存し、全員倒れてゲームオーバーになっても残る。途中セーブからも読み込み時に達成済みになる", () => {
  const storage = memory();
  const flow = open(storage);
  flow.check(team(3));
  flow.check({ ...team(3), allies: [], status: "dead" });
  assert.equal(open(storage).departSlots(), 2);
  const read = (/** @type {number} */ count) => open(memory(), recordsOf(emptyExpeditions(), [], emptyDex(), team(count))).done().includes("topTeam");
  assert.deepEqual([read(2), read(3)], [false, true]);
});

test("仲間の極意: 仲間全員の攻撃・防御だけが倍率どおり上がり、未達成と、主人公・敵は変わらない", () => {
  assert.equal(RATE, 1.1);
  const plain = team(0);
  assert.equal(open().check(plain).allyRate, undefined);
  const s = team(1);
  const after = open().check(s);
  for (const [i, a] of after.allies.entries()) {
    const before = allyPower(s.allies[i]);
    assert.deepEqual(allyPower(a), { ...before, atk: Math.round(before.atk * RATE), def: Math.round(before.def * RATE) });
  }
  assert.deepEqual(playerPower(after), playerPower(s));
  const foe = fromAscii(["####", "#@m#", "####"]).monsters[0];
  assert.deepEqual(monsterPower({ ...foe }), monsterPower(foe));
  assert.ok(isSavedGame(JSON.parse(JSON.stringify(after))));
});

test("仲間の極意は、あとから加わった・よみがえった・ストックから来た仲間にも 1 度だけ掛かる", () => {
  const storage = memory();
  open(storage).check(team(1));
  const flow = open(storage);
  const base = fromAscii(["#######", "#@....#", "#######"]);
  base.offer = { species: "karatoge", level: 5, ivs: S, shiny: false, x: 3, y: 1, skills: [] };
  const joined = reduce(flow.equip(base), { type: "recruit", accept: true });
  assert.equal(joined.allies[0].mastery, RATE);
  const checked = flow.check(joined);
  assert.equal(checked.allies[0].mastery, RATE);
  assert.equal(flow.equip(flow.equip(checked)), checked);

  const fallen = joined.allies[0];
  hurtParty(joined, fallen, 9999);
  assert.equal(bringBack(joined, fallen, 1)?.mastery, RATE);

  const stocked = startWithStock(flow.equip(createGame(3)), { id: 1, species: "karatoge", ivs: S, shiny: false, name: "" }, "tank");
  assert.equal(stocked.allies[0].mastery, RATE);
});

test("レベルアップの表示の能力値も、極意を掛けた値になる", () => {
  const s = open().check(team(1));
  const ally = s.allies[1];
  allyGainExp(s, createRng(1), ally, 100000);
  const up = s.events.filter((e) => e.kind === "levelUp").at(-1);
  assert.ok(up?.kind === "levelUp");
  assert.equal(up.after.atk, allyPower(ally).atk);
});

test("前の版の保存: 至高の相棒は極意ありで残り、2 体の枠は外れる。ほかの実績とぬしの累計は変わらない", () => {
  const storage = memory({ v: 1, data: { done: ["firstClear", "topAlly"], nushi: 2 } });
  assert.deepEqual(createAchievementStore(storage).load(), { done: ["firstClear", "topAlly"], nushi: 2 });
  const flow = open(storage);
  assert.equal(flow.departSlots(), 1);
  assert.equal(flow.equip(team(0)).allyRate, RATE);
  assert.equal(flow.dungeons().length, 2);
  flow.check(team(3));
  assert.equal(open(storage).departSlots(), 2);
  assert.equal(JSON.parse(storage.getItem(ACHIEVEMENT_STORE.key) ?? "").v, 2);
  const without = open(memory({ v: 1, data: { done: ["firstClear"] } }));
  assert.equal(without.equip(team(0)).allyRate, undefined);
});

test("実績画面: 至高の絆は達成後だけ解放内容を出す", () => {
  const row = (/** @type {string[]} */ done) => JSON.stringify(achievementRows(done).find((r) => r.id === "topTeam"));
  assert.ok(row(["topTeam"]).includes("出発時に連れて帰った仲間から2体選べる"));
  assert.ok(row([]).includes("3体が同時に") && !row([]).includes("2体"));
});
