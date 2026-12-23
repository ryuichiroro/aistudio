// 実績「極みの合成」（GD 193 章）: ＋30 の判定、途中での保存、合成の上がり幅。
import assert from "node:assert/strict";
import { test } from "node:test";
import { recordsOf } from "../src/core/achievements.js";
import { hurtParty } from "../src/core/actions.js";
import { emptyDex } from "../src/core/dex.js";
import { emptyExpeditions } from "../src/core/expeditions.js";
import { reduce } from "../src/core/reduce.js";
import { FUSE_GOALS } from "../src/data/achievements.js";
import { FUSE } from "../src/data/fuse.js";
import { createAchievements, createAchievementStore } from "../src/input/achievements.js";
import { fuseOptions } from "../src/input/fuse.js";
import { achievementRows } from "../src/ui/achievements.js";
import { fromAscii } from "./helpers.js";

const FUSE_GOAL = FUSE_GOALS.master;
const LOG = "実績『極みの合成』を達成！ 合成の極意を身につけた";
const NONE = { iv: null, skill: null, forget: null };
const none = { cleared: false, topAlly: false, topTeam: false, nushi: 0, fuse: 0, heroMax: false, allyMax: false };

function memory() {
  const data = new Map();
  return { getItem: (/** @type {string} */ key) => data.get(key) ?? null, setItem: (/** @type {string} */ key, /** @type {string} */ value) => data.set(key, value) };
}

const open = (storage = memory(), records = none) => createAchievements({ store: createAchievementStore(storage), records, enabled: true });

/** モコリ（獣・合成値 fuse）とカラトゲ（虫）を連れた state @param {number} fuse */
function party(fuse) {
  const s = fromAscii(["#######", "#@MK..#", "#######"], { rooms: [{ x: 1, y: 1, w: 5, h: 1 }], level: 10, ivs: 3 });
  s.allies[0].fuse = fuse;
  return s;
}

/** 1 体目に 2 体目を合成する（系統違い・珍しくないので +1） @param {import("../src/core/reduce.js").GameState} s */
const fuse = (s) => reduce(s, { type: "fuse", base: s.allies[0].id, material: s.allies[1].id, plan: NONE });

test("合成で ＋29 では未達成、＋30 で達成してログに一度だけ出す", () => {
  assert.ok(FUSE_GOAL <= FUSE.max);
  const flow = open();
  const low = fuse(party(FUSE_GOAL - 2));
  assert.equal(low.allies[0].fuse, FUSE_GOAL - 1);
  assert.ok(!flow.check(low).log.includes(LOG));
  assert.deepEqual(flow.done(), ["firstFuse"]);
  const top = flow.check(fuse(party(FUSE_GOAL - 1)));
  assert.deepEqual([top.allies[0].fuse, top.log.at(-1), flow.done()], [FUSE_GOAL, LOG, ["firstFuse", "fuseMaster"]]);
  assert.equal(flow.check(top), top);
});

test("入れ替えで迎えた仲間が ＋30 になっても達成する", () => {
  const s = party(FUSE_GOAL - 1);
  s.allies.push({ ...s.allies[1], id: 98, x: 4 });
  s.offer = { species: "karatoge", level: 5, ivs: { ...s.allies[0].ivs }, shiny: false, x: 5, y: 1, skills: [] };
  const flow = open();
  flow.check(reduce(s, { type: "recruit", accept: true, replace: s.allies[0].id }));
  assert.deepEqual(flow.done(), ["firstRecruit", "fullParty", "firstFuse", "fuseMaster"]);
});

test("達成したその場で保存し、仲間もろとも倒れてゲームオーバーになっても残る", () => {
  const storage = memory();
  const flow = open(storage);
  const state = flow.check(fuse(party(FUSE_GOAL - 1)));
  assert.deepEqual(open(storage).done(), ["firstFuse", "fuseMaster"], "冒険の途中でも保存されている");
  hurtParty(state, state.allies[0], 9999);
  flow.check({ ...state, status: "dead" });
  assert.deepEqual(open(storage).done(), ["firstFuse", "fuseMaster"]);
});

test("途中セーブの仲間が ＋30 なら読み込み時に達成済み、＋29 なら未達成", () => {
  for (const [value, done] of /** @type {const} */ ([[FUSE_GOAL - 1, ["firstFuse"]], [FUSE_GOAL, ["firstFuse", "fuseMaster"]]])) {
    const storage = memory();
    const flow = open(storage, recordsOf(emptyExpeditions(), [], emptyDex(), party(value)));
    assert.deepEqual(flow.done(), done);
    assert.deepEqual(open(storage).done(), done, "読み込んだだけで保存される");
  }
});

test("達成後は合成・入れ替え・候補の表示の上がり幅が 1 増え、未達成では増えない。上限は超えない", () => {
  const storage = memory();
  const before = open(storage);
  const plain = party(3);
  assert.equal(before.equip(plain), plain);
  assert.equal(fuse(plain).allies[0].fuse, 4);
  const reached = before.check(fuse(party(FUSE_GOAL - 1)));
  assert.equal(reached.fuseUp, 1, "達成したその冒険から効く");

  const after = open(storage);
  const next = after.equip(party(3));
  assert.equal(fuse(next).allies[0].fuse, 5);
  assert.equal(after.check(next), next);
  assert.ok(fuseOptions(next, { base: next.allies[0].id, material: null, plan: null })[0].label.includes("+3 → +5"));
  assert.equal(fuse(after.equip(party(FUSE.max - 1))).allies[0].fuse, FUSE.max);

  const full = after.equip(party(3));
  full.allies.push({ ...full.allies[1], id: 98, x: 4 });
  full.offer = { species: "karatoge", level: 5, ivs: { ...full.allies[0].ivs }, shiny: false, x: 5, y: 1, skills: [] };
  const swapped = reduce(full, { type: "recruit", accept: true, replace: full.allies[0].id });
  assert.equal(Math.max(...swapped.allies.map((a) => a.fuse ?? 0)), 5);
});

test("実績画面: 達成後だけ解放内容を出す", () => {
  const row = (/** @type {string[]} */ done) => JSON.stringify(achievementRows(done).find((r) => r.id === "fuseMaster"));
  assert.ok(row(["fuseMaster"]).includes("合成の極意"));
  assert.ok(!row([]).includes("極意"));
});
