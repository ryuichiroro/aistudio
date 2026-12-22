// 実績・記録・ダンジョン選びの、DOM を使わない計算（GD 189 章）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame } from "../src/core/reduce.js";
import { isExpeditions } from "../src/core/expeditions.js";
import { isHighScoreList, scoreEntry } from "../src/core/highscores.js";
import { ACHIEVEMENTS, ACHIEVEMENT_TEXT } from "../src/data/achievements.js";
import { dungeonById } from "../src/data/dungeons.js";
import { SPECIES } from "../src/data/monsters.js";
import { inDungeon } from "../src/input/in-dungeon.js";
import { achievementRows, unlockedPerks } from "../src/ui/achievements.js";
import { nextChoice } from "../src/ui/dungeon-pick.js";
import { clearHeading, scoreRows } from "../src/ui/records.js";

/** 強敵ダンジョンの解放内容 */
const hardText = ACHIEVEMENT_TEXT.dungeon(dungeonById("hard").name, dungeonById("hard").note);

test("実績画面: 達成済みは名前・説明・解放内容、未達成は名前と条件だけ", () => {
  const a = ACHIEVEMENTS.find((row) => row.id === "firstClear");
  assert.deepEqual(achievementRows([a.id]).find((row) => row.id === a.id), { id: a.id, name: a.name, done: true, note: a.note, unlocks: `【ダンジョン解放】${hardText}` });
  assert.deepEqual(achievementRows([]).find((row) => row.id === a.id), { id: a.id, name: a.name, done: false, condition: a.condition });
  const plain = { ...a, id: "plain", unlocks: undefined };
  const rows = achievementRows(["plain", "unknown"], [a, plain]);
  assert.deepEqual(rows.map((r) => [r.id, r.done]), [[a.id, false], ["plain", true]], "定義の順に並び、知らない id は出ない");
  assert.equal(/** @type {any} */ (rows[1]).unlocks, null, "解放するものがない実績");
  for (const row of achievementRows([])) assert.ok(!JSON.stringify(row).includes(dungeonById("hard").name), "未達成では解放内容を明かさない");
});

test("実績画面: 解放済みの効果を種類ごとにまとめ、未達成のものは出さない", () => {
  assert.deepEqual(unlockedPerks([]), []);
  assert.deepEqual(unlockedPerks(["firstClear"]), [{ kind: "ダンジョン解放", items: [{ id: "firstClear", text: hardText, on: null }] }]);
  const waves = new Set(SPECIES.flatMap((s) => s.bossUnlock ?? [])).size; // 大ボスの撃破で解放される弾の数
  const all = unlockedPerks(ACHIEVEMENTS.map((a) => a.id));
  assert.deepEqual(all.map((g) => [g.kind, g.items.length]), [["パッシブ", 5], ["ダンジョン解放", 2], ["称号", 7], ["機能解放", 1], ["モンスター解放", waves]]);
  assert.deepEqual(all.flatMap((g) => g.items.map((p) => p.on)), [true, true, true, true, true, ...Array(10 + waves).fill(null)], "選べるのはパッシブだけ");
  const [passive] = unlockedPerks(["fuseMaster", "fuseExpert"], ["fuseExpert"]);
  assert.deepEqual(passive.items.map((p) => [p.id, p.on]), [["fuseMaster", true], ["fuseExpert", false]], "合成の極意は 1 つずつ選べる");
});

test("記録とハイスコア: ダンジョンの種類が付き、保存の形に合う。種類のない前の記録は通常", () => {
  const state = createGame(1);
  const old = scoreEntry(state);
  const normal = inDungeon(old, state);
  const hard = inDungeon(old, { dungeon: "hard" });
  assert.ok(isHighScoreList([old, normal, hard]));
  const rows = scoreRows([old, normal, hard]);
  for (const [i, id] of /** @type {const} */ (["normal", "normal", "hard"]).entries()) assert.ok(rows[i].endsWith(dungeonById(id).name), rows[i]);
  const clear = { run: "r", at: 0, boss: null, level: 1, turns: 1, time: null, seed: 1, party: [], equipment: [] };
  const hardClear = inDungeon(clear, { dungeon: "hard" });
  assert.ok(isExpeditions({ stock: [], clears: [hardClear], nextId: 1 }));
  assert.ok(clearHeading(clear).includes(dungeonById("normal").name));
  assert.ok(clearHeading(hardClear).includes(dungeonById("hard").name));
});

test("ダンジョン選び: 移動キーで前後に動き、端で回る。ほかのキーは受け取らない", () => {
  assert.deepEqual(["ArrowDown", "ArrowRight", "ArrowUp", "KeyA"].map((c) => nextChoice(c, 0, 2)), [1, 1, 1, 1]);
  assert.equal(nextChoice("KeyS", 1, 2), 0);
  assert.deepEqual([nextChoice("ArrowDown", -1, 2), nextChoice("ArrowUp", -1, 2)], [0, 1], "どれも選んでいないとき");
  assert.deepEqual(["Enter", "Digit1", "KeyQ", "Escape"].map((c) => nextChoice(c, 0, 2)), [null, null, null, null]);
});
